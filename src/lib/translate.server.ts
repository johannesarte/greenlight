import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import {
  AFFECTED_GROUPS,
  COUNTRIES,
  DATA_CATEGORIES,
  DATA_LOCATIONS,
  DECISIONS,
  FIELD_KEYS,
  HUMAN_OVERRIDES,
  INVOLVEMENTS,
  JURISDICTIONS,
  ORG_TYPES,
  PUBLIC_INTERACTIONS,
  PURPOSES,
  RETENTIONS,
  SCALES,
  SUBPROCESSORS,
  VENDOR_TERMS,
  VENDOR_TRAINING,
  YES_NO_UNKNOWN,
  answersSchema,
  type Answers,
  type Evidence,
} from "./assessment/schema";
import { validateExtraction } from "./assessment/validate";

export type TranslateResult =
  | { ok: true; answers: Answers; evidence: Evidence }
  | { ok: false; error: string };

// The model only turns the description into fields. It never names a law, a risk class or advice:
// those come from the rule files alone.
const INSTRUCTIONS = `You turn a description of how an organisation wants to use an AI tool, and optionally an excerpt from the vendor's own documents, into structured fields.
Rules:
- Only fill a field when the text clearly supports it. Otherwise use "unknown" (or an empty list). Never guess.
- For every field you fill, add an evidence entry with the field name, the exact words copied from the text that support it, and your confidence from 0 to 1.
- Quotes must be copied character for character from the description or the vendor document, in its original language.
- vendor_staff_access is "yes" when the vendor's staff may read or review customer content, "no" when the text rules that out.
- retention is how long the vendor keeps customer content: "not_stored", "up_to_30_days", "up_to_1_year" or "longer" (more than a year, or no stated limit while it says data is kept).
- vendor_jurisdiction is where the vendor company is legally established: "eu" (EU or EEA), "us" or "other".
- subprocessors is "none" when the text says no other companies process the data, "eu_only" when all are in the EU or EEA, "outside_eu" when at least one is elsewhere.
- gpai_code_signed is "yes" only when the text says the maker of the AI model has signed the EU General-Purpose AI Code of Practice, "no" when it says it has not.
- vendor_terms is "published" only when the text includes or cites the vendor's own privacy policy or data terms; otherwise "unknown". Never "not_found".
- data_location is where data is stored and processed, not where the vendor company is established.
- Do not give legal advice, risk levels or law references. Only fill the fields.
- country is the two-letter code of the country the organisation is in, "non_eu" when it is outside the EU and EEA, and "unknown" unless the text says where the organisation is.
- tool.name is the product name as written in the text, or an empty string. tool.vendor only if the text names the vendor, otherwise null.`;

const en = (values: readonly string[]) => ({ type: "string", enum: [...values] });
const list = (values: readonly string[]) => ({ type: "array", items: en(values) });

const JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [...FIELD_KEYS, "tool", "evidence"],
  properties: {
    country: en(COUNTRIES),
    org_type: en(ORG_TYPES),
    tool: {
      type: "object",
      additionalProperties: false,
      required: ["name", "vendor"],
      properties: { name: { type: "string" }, vendor: { type: ["string", "null"] } },
    },
    involvement: en(INVOLVEMENTS),
    purposes: list(PURPOSES),
    decision_about_people: en(DECISIONS),
    affected_groups: list(AFFECTED_GROUPS),
    public_interaction: list(PUBLIC_INTERACTIONS),
    data_categories: list(DATA_CATEGORIES),
    data_location: en(DATA_LOCATIONS),
    vendor_trains_on_data: en(VENDOR_TRAINING),
    dpa_signed: en(YES_NO_UNKNOWN),
    vendor_staff_access: en(YES_NO_UNKNOWN),
    retention: en(RETENTIONS),
    vendor_jurisdiction: en(JURISDICTIONS),
    subprocessors: en(SUBPROCESSORS),
    gpai_code_signed: en(YES_NO_UNKNOWN),
    vendor_terms: en(VENDOR_TERMS),
    scale: en(SCALES),
    human_override: en(HUMAN_OVERRIDES),
    evidence: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["field", "quote", "confidence"],
        properties: {
          field: en(FIELD_KEYS),
          quote: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
  },
};

const outputSchema = answersSchema.extend({
  evidence: z.array(z.object({ field: z.string(), quote: z.string(), confidence: z.number() })),
});

export async function translateDescriptionText(text: string, vendorText = ""): Promise<TranslateResult> {
  const content = vendorText ? `DESCRIPTION:\n${text}\n\nVENDOR DOCUMENT:\n${vendorText}` : text;
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content }],
      text: {
        format: { type: "json_schema", name: "ai_tool_use", schema: JSON_SCHEMA, strict: true },
      },
    });
    let json = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") json += event.delta;
    }
    const parsed = outputSchema.safeParse(JSON.parse(json));
    if (!parsed.success) {
      console.error("AI output did not match the schema", parsed.error);
      return { ok: false, error: "We couldn't read the description. Please fill in the form instead." };
    }
    const { evidence, ...answers } = parsed.data;
    return { ok: true, ...validateExtraction(text, answers, evidence, vendorText) };
  } catch (error) {
    console.error(error);
    if (error instanceof GatewayError && error.code === "payment_required")
      return { ok: false, error: "The AI reading is out of credits. Please fill in the form instead." };
    return { ok: false, error: "We couldn't read the description right now. Please fill in the form instead." };
  }
}
