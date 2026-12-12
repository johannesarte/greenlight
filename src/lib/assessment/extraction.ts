import { questionFor } from "./questions";
import { FIELD_KEYS, FIELD_VALUES, MULTI_FIELDS, type FieldKey } from "./schema";

/** What the AI reads from the description. Country is chosen by the user and vendor terms come from the vendor check. */
export const EXTRACT_FIELDS: FieldKey[] = FIELD_KEYS.filter((f) => f !== "country" && f !== "vendor_terms");
/**
 * Facts about the organisation's own use, which context can settle without one quotable phrase.
 * Every other field, vendor facts above all, needs a quote that is in the text.
 */
export const INFERABLE_WITHOUT_QUOTE: readonly FieldKey[] = ["org_type", "involvement", "purposes", "decision_about_people", "affected_groups", "public_interaction"];

export interface RawField { value: string | string[]; quote: string; inferred: boolean }
export interface RawExtraction {
  tool: { name: string; vendor: string | null };
  fields: Partial<Record<string, RawField>>;
}

export const isMulti = (field: FieldKey) => MULTI_FIELDS.includes(field);

/** Strict JSON schema for the model: every field is {value, quote, inferred} and value is the form's own enum. */
export function extractionJsonSchema() {
  const field = (key: FieldKey) => {
    const option = { type: "string", enum: [...FIELD_VALUES[key]] };
    return {
      type: "object", additionalProperties: false, required: ["value", "quote", "inferred"],
      properties: { value: isMulti(key) ? { type: "array", items: option } : option, quote: { type: "string" }, inferred: { type: "boolean" } },
    };
  };
  return {
    type: "object", additionalProperties: false, required: ["tool", "fields"],
    properties: {
      tool: { type: "object", additionalProperties: false, required: ["name", "vendor"], properties: { name: { type: "string" }, vendor: { type: ["string", "null"] } } },
      fields: { type: "object", additionalProperties: false, required: [...EXTRACT_FIELDS], properties: Object.fromEntries(EXTRACT_FIELDS.map((key) => [key, field(key)])) },
    },
  };
}

/** The option list for the prompt, written from the form's own questions so the two cannot drift apart. */
export function optionsGuide(): string {
  return EXTRACT_FIELDS.map((key) => {
    const q = questionFor(key);
    const options = FIELD_VALUES[key].map((value) => `${value} (${q?.options.find((o) => o.value === value)?.label ?? value})`);
    return `- ${key}, ${isMulti(key) ? "a list, empty when unknown" : "one value"}. ${q?.title ?? ""} Values: ${options.join("; ")}`;
  }).join("\n");
}

const blankFields = (): Record<string, RawField> =>
  Object.fromEntries(EXTRACT_FIELDS.map((key) => [key, { value: isMulti(key) ? [] : "unknown", quote: "", inferred: false }]));

export const FEW_SHOT_INPUT = "We want to use ChatGPT as a chatbot for our website where users can ask questions about the municipality and get answers quick.";
export const FEW_SHOT_OUTPUT: RawExtraction = {
  tool: { name: "ChatGPT", vendor: "OpenAI" },
  fields: {
    ...blankFields(),
    org_type: { value: "public_authority", quote: "the municipality", inferred: true },
    purposes: { value: ["customer_chat"], quote: "chatbot for our website", inferred: false },
    public_interaction: { value: ["chatbot_public"], quote: "users can ask questions", inferred: true },
    affected_groups: { value: ["citizens"], quote: "", inferred: true },
    decision_about_people: { value: "none", quote: "", inferred: true },
  },
};

