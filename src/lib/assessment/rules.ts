// Rules are data, not code: each one names its law, article, official source and the date a
// person last reviewed it. The engine (engine.ts) only matches conditions; it holds no law.

export type Light = "green" | "amber" | "red";
export type Layer = "law" | "advice" | "policy";
export type PackId = "base" | "national_se" | "public_sector" | "hr" | "schools" | "policy";
export type Owner = "Legal" | "IT" | "HR" | "Management" | "Vendor";
export type Effort = "Hours" | "Days" | "Weeks";

export type Condition =
  | { always: true }
  | { all: Condition[] }
  | { any: Condition[] }
  | { field: string; equals: string }
  | { field: string; not: string }
  | { field: string; contains_any: string[] }
  | { field: string; gte: number };

export interface Rule {
  id: string;
  pack: PackId;
  layer: Layer;
  law: string;
  article: string;
  /** The official text, linked to the article where the source allows it. */
  source_url?: string;
  /** A readable copy of the same article, shown beside the official text. */
  explainer_url?: string;
  law_version?: string;
  reviewed: string;
  title: string;
  /** Policy rules drafted from an uploaded policy: the exact sentence the rule came from. */
  quote?: string;
  when: Condition;
  then: {
    light: Light;
    obligation: string;
    owner?: Owner;
    effort?: Effort;
    /** For red rules: the change that would turn the light amber. */
    fix?: string;
    /** Ready-to-paste requirement for tender documents, shown to public bodies. */
    tender?: string;
  };
}

export { validatedRules as RULES } from "@/rules/validate";
import { validatedRules as RULES } from "@/rules/validate";

export const POLICY_RULES = RULES.filter((r) => r.pack === "policy");

// ---------- Data guide: which kinds of data may go into this tool ----------
// Same five rows for every tool. The first level whose condition matches gives the answer,
// so the last level of each row always matches.
export interface DataGuideRow {
  id: string;
  label: string;
  examples: string;
  reviewed: string;
  levels: { when: Condition; light: Light; text: string }[];
}

export const DATA_GUIDE: DataGuideRow[] = [
  {
    id: "public",
    label: "Public information",
    examples: "Press releases, published decisions",
    reviewed: "2026-12-12",
    levels: [{ when: { always: true }, light: "green", text: "Fine to put in." }],
  },
  {
    id: "internal",
    label: "Internal, not personal",
    examples: "Draft texts, internal plans",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { field: "vendor_trains_on_data", equals: "no" },
        light: "green",
        text: "Fine to put in: the vendor does not train on your data.",
      },
      {
        when: { field: "vendor_trains_on_data", equals: "opt_out" },
        light: "amber",
        text: "Fine once the opt-out from training is switched on.",
      },
      {
        when: { field: "vendor_trains_on_data", equals: "yes" },
        light: "red",
        text: "Keep it out: the vendor trains on what you put in.",
      },
      {
        when: { always: true },
        light: "amber",
        text: "Wait until you know whether the vendor trains on your data.",
      },
    ],
  },
  {
    id: "personal",
    label: "Personal data",
    examples: "Names, emails, case details about a person",
    reviewed: "2026-12-12",
    levels: [
      {
        when: {
          all: [
            { field: "dpa_signed", equals: "yes" },
            { field: "data_location", equals: "eu" },
          ],
        },
        light: "green",
        text: "Allowed: the agreement with the vendor is signed and the data stays in the EU.",
      },
      {
        when: { field: "dpa_signed", equals: "no" },
        light: "red",
        text: "Keep it out until the agreement with the vendor is signed.",
      },
      {
        when: { always: true },
        light: "amber",
        text: "Only with a signed agreement with the vendor and an approved storage location.",
      },
    ],
  },
  {
    id: "sensitive",
    label: "Sensitive personal data",
    examples: "Health, ethnicity, union membership, personal identity numbers",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { always: true },
        light: "red",
        text: "Usually no. Only after an impact assessment (DPIA) and with a specific legal basis.",
      },
    ],
  },
  {
    id: "secret",
    label: "Secret or classified",
    examples: "Information covered by secrecy, security-protected information",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { always: true },
        light: "red",
        text: "Keep it out, unless it is approved for this specific tool.",
      },
    ],
  },
];
