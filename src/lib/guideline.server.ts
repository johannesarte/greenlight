import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { checkRewrite } from "./assessment/guideline";

export type RewriteResult = { ok: true; lines: Record<string, string> } | { ok: false; error: string };

// The model only rewords lines of an already filled template. Rules and legal references are never sent to it.
const INSTRUCTIONS = `You polish lines of a staff guideline about an AI tool. Each line is already correct; you only make it read smoothly.
Rules:
- Return every line with the same id, as one short, plain English sentence a non-technical employee understands.
- Keep the meaning exactly. Do not add advice, conditions, examples, rules, laws or numbers, and do not remove any.
- Keep every name, product name, plan name and abbreviation exactly as written.
- If a line already reads well, return it unchanged.`;

const JSON_SCHEMA = {
  type: "object", additionalProperties: false, required: ["lines"],
  properties: { lines: { type: "array", items: {
    type: "object", additionalProperties: false, required: ["id", "text"],
    properties: { id: { type: "string" }, text: { type: "string" } },
  } } },
};
const rawSchema = z.object({ lines: z.array(z.object({ id: z.string(), text: z.string() })) });

export async function rewriteGuidelineLines(lines: { id: string; text: string }[]): Promise<RewriteResult> {
  const fallback = "We couldn't smooth the wording right now. The guideline is complete as it is.";
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra", instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `LINES:\n${JSON.stringify(lines)}` }],
      text: { format: { type: "json_schema", name: "guideline_lines", schema: JSON_SCHEMA, strict: true } },
    });
    let json = "";
    for await (const event of stream) if (event.type === "response.output_text.delta") json += event.delta;
    const parsed = rawSchema.safeParse(JSON.parse(json));
    if (!parsed.success) { console.error("Guideline rewrite did not match the schema", parsed.error); return { ok: false, error: fallback }; }
    return { ok: true, lines: checkRewrite(lines, parsed.data.lines) };
  } catch (error) {
    console.error(error);
    if (error instanceof GatewayError && error.code === "payment_required")
      return { ok: false, error: "The AI rewording is out of credits. The guideline is complete as it is." };
    return { ok: false, error: fallback };
  }
}
