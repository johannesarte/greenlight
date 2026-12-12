import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { FEW_SHOT_INPUT, FEW_SHOT_OUTPUT, extractionJsonSchema, optionsGuide } from "./assessment/extraction";
import type { Answers, Evidence } from "./assessment/schema";
import { validateExtraction } from "./assessment/validate";

export type TranslateResult =
  | { ok: true; answers: Answers; evidence: Evidence; /** The model's JSON exactly as it came back, for debugging. */ raw: string }
  | { ok: false; error: string };

// The model only turns the description into fields. It never names a law, a risk class or advice:
// those come from the rule files alone.
const INSTRUCTIONS = `You turn a description of how an organisation wants to use an AI tool, and optionally an excerpt from the vendor's own documents, into the fields of a form. A person checks every field afterwards.

Each field is {value, quote, inferred}:
- value: exactly one of the option values listed for that field (the word before the bracket), never the label in brackets and never your own wording. Use "unknown", or an empty list for list fields, when the text does not settle it.
- quote: the shortest phrase that supports the value, copied character for character from the text in its original language. Use "" when value is unknown.
- inferred: false when the text states the fact outright. true when you conclude it from context.

Inferring:
- Do infer facts about the organisation and its use when the context makes them the natural reading. "municipality" means org_type public_authority. "a chatbot on our website where users ask questions" means purposes customer_chat and public_interaction chatbot_public. A municipality's website visitors are citizens. A tool that only answers general questions makes no decisions about people.
- An inferred field still gets a quote: the phrase you concluded it from. Only when no single phrase carries it may the quote be "".
- Never infer what only the vendor or a contract can settle: data_location, vendor_trains_on_data, dpa_signed, vendor_staff_access, retention, vendor_jurisdiction, subprocessors, gpai_code_signed. Fill these only when the text states them, with inferred false. Otherwise unknown.
- data_categories: fill only what the text says goes in. When people may type anything, leave it unknown so the user is asked.
- Never guess scale or human_override.

Other rules:
- tool.name is the product name as written in the text, or "". tool.vendor is the company that makes it when the text names it or the product is widely known (ChatGPT is made by OpenAI), otherwise null.
- data_location is where data is stored and processed, not where the vendor company is established.
- retention "longer" means more than a year, or kept with no stated limit.
- Give no legal advice, no risk level and no law references. Only fill the fields.

Fields and their option values, as "value (label)":
${optionsGuide()}

Example
Input: ${JSON.stringify(FEW_SHOT_INPUT)}
Output: ${JSON.stringify(FEW_SHOT_OUTPUT)}
In the example, data_categories stays unknown because citizens may type personal data and the user must be asked, and data_location and dpa_signed stay unknown because the text does not state them.`;

const rawField = z.object({ value: z.union([z.string(), z.array(z.string())]), quote: z.string(), inferred: z.boolean() });
// Deliberately loose: one odd field must not throw away the whole reading. validateExtraction keeps only real option values.
const outputSchema = z.object({
  tool: z.object({ name: z.string(), vendor: z.string().nullable() }),
  fields: z.record(z.string(), rawField),
});

export async function translateDescriptionText(text: string, vendorText = ""): Promise<TranslateResult> {
  const content = vendorText ? `DESCRIPTION:\n${text}\n\nVENDOR DOCUMENT:\n${vendorText}` : text;
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content }],
      text: { format: { type: "json_schema", name: "ai_tool_use", schema: extractionJsonSchema(), strict: true } },
    });
    let json = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") json += event.delta;
    }
    console.log("[extraction] raw LLM JSON:", json);
    const parsed = outputSchema.safeParse(JSON.parse(json));
    if (!parsed.success) {
      console.error("[extraction] AI output did not match the schema", parsed.error);
      return { ok: false, error: "We couldn't read the description. Please fill in the facts yourself." };
    }
    return { ok: true, ...validateExtraction(text, parsed.data, vendorText), raw: json };
  } catch (error) {
    console.error(error);
    if (error instanceof GatewayError && error.code === "payment_required")
      return { ok: false, error: "The AI reading is out of credits. Please fill in the facts yourself." };
    return { ok: false, error: "We couldn't read the description right now. Please fill in the facts yourself." };
  }
}
