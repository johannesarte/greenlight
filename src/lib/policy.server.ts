import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { POLICY_FIELDS, POLICY_FIELD_KEYS, POLICY_OWNERS, checkDrafts, type NotCheckable, type PolicyDraft } from "./assessment/policy";

export type DraftPolicyResult =
  | { ok: true; drafts: PolicyDraft[]; notCheckable: NotCheckable[] }
  | { ok: false; error: string };

// The model only rewrites the organisation's own sentences as conditions. It adds no rules and no law.
const INSTRUCTIONS = `You turn an organisation's own AI policy into draft rules for a rule engine. You only translate what the policy says.
Rules:
- One draft per concrete, checkable requirement in the policy. Never add a rule the policy does not state, and never cite or apply any law.
- quote is the sentence the rule comes from, copied character for character from the policy, in its original language.
- title (max 8 words) and obligation (one plain sentence telling the organisation what to do) are in English.
- conditions say when the rule applies, using only the listed fields and values. All conditions must hold; within one condition any listed value is enough. Use an empty list when the rule applies to every AI tool (for example "new tools need IT approval").
- light is "red" when the policy forbids the situation outright, "amber" when it requires a step first (an approval, an agreement, a check).
- owner is who must act: Legal, IT, HR, Management or Vendor.
- Sentences too vague to check (for example "use AI responsibly"), or about things the fields cannot express, go in not_checkable with the copied quote and a short reason in English. Do not turn them into rules.
Fields and values:
${POLICY_FIELD_KEYS.map((field) => `- ${field}: ${POLICY_FIELDS[field].join(", ")}`).join("\n")}
Notes: data_categories "personal" is ordinary personal data, "special_category" is sensitive data such as health; affected_groups "citizens" are members of the public served by a public body; vendor_trains_on_data "yes" means the vendor trains its AI on the customer's data.`;

const text = { type: "string" };
const JSON_SCHEMA = {
  type: "object", additionalProperties: false, required: ["rules", "not_checkable"],
  properties: {
    rules: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["title", "obligation", "quote", "light", "owner", "conditions"],
      properties: {
        title: text, obligation: text, quote: text,
        light: { type: "string", enum: ["amber", "red"] }, owner: { type: "string", enum: [...POLICY_OWNERS] },
        conditions: { type: "array", items: {
          type: "object", additionalProperties: false, required: ["field", "values"],
          properties: { field: { type: "string", enum: POLICY_FIELD_KEYS }, values: { type: "array", items: text } },
        } },
      },
    } },
    not_checkable: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["quote", "reason"], properties: { quote: text, reason: text },
    } },
  },
};

const rawSchema = z.object({
  rules: z.array(z.object({
    title: z.string(), obligation: z.string(), quote: z.string(), light: z.string(), owner: z.string(),
    conditions: z.array(z.object({ field: z.string(), values: z.array(z.string()) })),
  })),
  not_checkable: z.array(z.object({ quote: z.string(), reason: z.string() })),
});

export async function draftPolicyRulesFromText(policyText: string): Promise<DraftPolicyResult> {
  const fallback = "We couldn't read the policy right now. Try again, or continue without it.";
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra", instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `POLICY:\n${policyText}` }],
      text: { format: { type: "json_schema", name: "policy_rules", schema: JSON_SCHEMA, strict: true } },
    });
    let json = "";
    for await (const event of stream) if (event.type === "response.output_text.delta") json += event.delta;
    const parsed = rawSchema.safeParse(JSON.parse(json));
    if (!parsed.success) { console.error("Policy draft did not match the schema", parsed.error); return { ok: false, error: fallback }; }
    return { ok: true, ...checkDrafts(policyText, parsed.data.rules, parsed.data.not_checkable) };
  } catch (error) {
    console.error(error);
    if (error instanceof GatewayError && error.code === "payment_required")
      return { ok: false, error: "The AI reading is out of credits. Continue without the policy for now." };
    return { ok: false, error: fallback };
  }
}
