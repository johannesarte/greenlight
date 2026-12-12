import type { Condition, Owner, Rule } from "./rules";
import {
  AFFECTED_GROUPS, DATA_CATEGORIES, DATA_LOCATIONS, DECISIONS, HUMAN_OVERRIDES, PUBLIC_INTERACTIONS, PURPOSES,
  VENDOR_TRAINING, YES_NO_UNKNOWN,
} from "./schema";
import { normalise } from "./vendors";

// The only facts an uploaded policy may refer to, each with its closed list of values.
export const POLICY_FIELDS = {
  purposes: PURPOSES, data_categories: DATA_CATEGORIES, affected_groups: AFFECTED_GROUPS,
  public_interaction: PUBLIC_INTERACTIONS, data_location: DATA_LOCATIONS, vendor_trains_on_data: VENDOR_TRAINING,
  dpa_signed: YES_NO_UNKNOWN, decision_about_people: DECISIONS, human_override: HUMAN_OVERRIDES,
} as const satisfies Record<string, readonly string[]>;
export type PolicyField = keyof typeof POLICY_FIELDS;
export const POLICY_FIELD_KEYS = Object.keys(POLICY_FIELDS) as PolicyField[];
export const POLICY_OWNERS = ["Legal", "IT", "HR", "Management", "Vendor"] as const satisfies readonly Owner[];

export interface PolicyDraft {
  id: string;
  title: string;
  obligation: string;
  /** The exact sentence in the uploaded policy this rule came from. */
  quote: string;
  light: "amber" | "red";
  owner: Owner;
  /** All must hold. Empty means the rule applies to every AI tool. */
  conditions: { field: PolicyField; values: string[] }[];
  /** Only approved drafts are used. `approvedOn` is the day a person approved it. */
  approved: boolean;
  approvedOn?: string;
}
export interface NotCheckable { quote: string; reason: string }
export interface RawDraft {
  title: string; obligation: string; quote: string; light: string; owner: string;
  conditions: { field: string; values: string[] }[];
}

/**
 * Runs on what the AI drafted, before a person sees it. A draft survives only if its quote is
 * really in the policy and it uses known facts and values; otherwise it is listed as not checkable.
 */
export function checkDrafts(
  policyText: string, raw: readonly RawDraft[], rawNotCheckable: readonly NotCheckable[],
): { drafts: PolicyDraft[]; notCheckable: NotCheckable[] } {
  const haystack = normalise(policyText);
  const inPolicy = (quote: string) => normalise(quote).length >= 8 && haystack.includes(normalise(quote));
  const drafts: PolicyDraft[] = [];
  const notCheckable = rawNotCheckable.filter((item) => inPolicy(item.quote));
  for (const item of raw) {
    if (!inPolicy(item.quote)) continue; // not in the document: an invented rule, dropped silently
    const conditions = item.conditions.flatMap((c) => {
      const allowed: readonly string[] | undefined = (POLICY_FIELDS as Record<string, readonly string[]>)[c.field];
      const values = allowed ? c.values.filter((v) => allowed.includes(v)) : [];
      return allowed ? [{ field: c.field as PolicyField, values }] : [];
    });
    const usable = (item.light === "amber" || item.light === "red") && conditions.length === item.conditions.length &&
      conditions.every((c) => c.values.length > 0) && item.title.trim() && item.obligation.trim();
    if (!usable) {
      notCheckable.push({ quote: item.quote.trim(), reason: "Could not be matched to the facts Greenlight asks about." });
      continue;
    }
    drafts.push({
      id: `POL-OWN-${drafts.length + 1}`, title: item.title.trim(), obligation: item.obligation.trim(),
      quote: item.quote.trim(), light: item.light as "amber" | "red",
      owner: (POLICY_OWNERS as readonly string[]).includes(item.owner) ? (item.owner as Owner) : "Management",
      conditions, approved: false,
    });
  }
  return { drafts, notCheckable };
}

/** Approved drafts in the engine's rule format. */
export function policyRulesFrom(drafts: readonly PolicyDraft[], policyName: string): Rule[] {
  return drafts.filter((d) => d.approved).map((d) => {
    const when: Condition = d.conditions.length
      ? { all: d.conditions.map((c) => ({ field: c.field, contains_any: c.values })) }
      : { always: true };
    return {
      id: d.id, pack: "policy", layer: "policy", law: "Your policy", article: policyName || "Uploaded policy",
      reviewed: d.approvedOn ?? "2026-12-12", title: d.title, quote: d.quote, when,
      then: {
        light: d.light, obligation: d.obligation, owner: d.owner,
        ...(d.light === "red" ? { fix: "Change the plan so this rule in your policy no longer applies." } : {}),
      },
    };
  });
}
