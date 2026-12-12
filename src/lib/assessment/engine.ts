import { DATA_GUIDE, RULES, type Condition, type Light, type PackId, type Rule } from "./rules";
import { EU_COUNTRIES, type Answers, type FieldKey } from "./schema";

export type Role = "deployer" | "provider" | "unknown";
export type RiskClass = "prohibited" | "high_risk" | "transparency" | "minimal";
type Facts = Record<string, string | readonly string[] | number>;

export interface FiredRule extends Rule {
  /** True when the rule was last reviewed more than six months ago. */
  stale: boolean;
  /** True when the user ticked this step as done. Only amber steps can be ticked. */
  done: boolean;
}

export interface Assessment {
  light: Light;
  role: Role;
  riskClass: RiskClass;
  packs: PackId[];
  fired: FiredRule[];
  unknownFields: FieldKey[];
  /** Steps still open: unticked amber and red rules plus one per unknown fact. */
  openSteps: number;
  /** Which kinds of data may go into this tool, one row per data type. */
  dataGuide: DataGuideAnswer[];
}

export interface DataGuideAnswer {
  id: string;
  label: string;
  examples: string;
  light: Light;
  text: string;
}

/** Red rules need the plan to change and unknown facts need an answer, so neither can be ticked off. */
export const canTick = (rule: Rule) => rule.then.light === "amber" && rule.id !== "UNKNOWNS";

const ANNEX_III = [
  "recruitment",
  "worker_management",
  "credit_scoring",
  "insurance_pricing",
  "education_assessment",
  "essential_public_services",
  "law_enforcement",
  "migration",
  "justice",
  "critical_infrastructure",
  "biometric_id",
  "emotion_recognition",
];
const SCORING = [
  "credit_scoring",
  "insurance_pricing",
  "social_scoring",
  "recruitment",
  "worker_management",
  "education_assessment",
];
const PERSONAL = ["personal", "special_category", "biometric", "criminal"];
const SENSITIVE = ["special_category", "biometric", "criminal"];
const RANK: Record<Light, number> = { green: 0, amber: 1, red: 2 };
const STALE_AFTER_MS = 183 * 24 * 60 * 60 * 1000;

const hasAny = (list: readonly string[], values: readonly string[]) =>
  list.some((v) => values.includes(v));

function riskClassOf(a: Answers): RiskClass {
  if (hasAny(a.purposes, ["social_scoring", "emotion_recognition"])) return "prohibited";
  if (hasAny(a.purposes, ANNEX_III)) return "high_risk";
  if (hasAny(a.public_interaction, ["chatbot_public", "publishes_generated_content", "deepfake"]))
    return "transparency";
  return "minimal";
}

function unknownFieldsOf(a: Answers, personalData: string, coreOnly: boolean): FieldKey[] {
  const out: FieldKey[] = [];
  const single: FieldKey[] = ["country", "org_type", "decision_about_people", "human_override"];
  if (!coreOnly) single.push("involvement", "scale");
  // Vendor facts only matter once personal data is, or may be, involved.
  if (coreOnly || personalData !== "no") single.push(
      "data_location",
      "vendor_trains_on_data",
      "dpa_signed",

    );
  if (!coreOnly && personalData !== "no") single.push("vendor_staff_access", "retention", "vendor_jurisdiction", "subprocessors");
  for (const key of single) if (a[key] === "unknown") out.push(key);
  const multi: FieldKey[] = ["purposes", "affected_groups", "public_interaction", "data_categories"];
  for (const key of multi) if (a[key].length === 0) out.push(key);
  return out;
}

function matches(c: Condition, facts: Facts): boolean {
  if ("always" in c) return true;
  if ("all" in c) return c.all.every((x) => matches(x, facts));
  if ("any" in c) return c.any.some((x) => matches(x, facts));
  const value = facts[c.field];
  if ("gte" in c) return typeof value === "number" && value >= c.gte;
  if ("contains_any" in c) {
    if (typeof value === "string") return c.contains_any.includes(value);
    return typeof value === "object" && hasAny(value, c.contains_any);
  }
  if ("equals" in c) return value === c.equals;
  return value !== c.not;
}

export function assess(
  answers: Answers,
  options: {
    policyIds?: readonly string[];
    /** Rules approved from the organisation's own uploaded policy. They can only tighten the result. */
    policyRules?: readonly Rule[];
    doneIds?: readonly string[]; today?: Date; coreOnly?: boolean;
  } = {},
): Assessment {
  const policyIds = options.policyIds ?? [];
  // An uploaded policy can never loosen the answer: green rules are dropped, and every rule is
  // forced into the policy pack and layer so it cannot pose as law.
  const ownRules: Rule[] = (options.policyRules ?? [])
    .filter((rule) => rule.then.light !== "green")
    .map((rule) => ({ ...rule, pack: "policy", layer: "policy" }));
  const allRules = [...RULES, ...ownRules];
  const usesPolicy = (rule: Rule) => rule.pack !== "policy" || policyIds.includes(rule.id) || ownRules.includes(rule);
  const doneIds = options.doneIds ?? [];
  const today = options.today ?? new Date("2026-12-12");
  const national =
    answers.country === "SE"
      ? "se"
      : answers.country === "non_eu" || answers.country === "unknown"
        ? answers.country
        : (EU_COUNTRIES as readonly string[]).includes(answers.country)
          ? "none"
          : "unknown";

  const isPublic = answers.org_type === "public_authority" || answers.org_type === "other_public";
  const role: Role =
    answers.involvement === "unknown"
      ? "unknown"
      : answers.involvement === "build" || answers.involvement === "rebrand"
        ? "provider"
        : "deployer";
  const riskClass = riskClassOf(answers);
  const personalData =
    answers.data_categories.length === 0
      ? "unknown"
      : hasAny(answers.data_categories, PERSONAL)
        ? "yes"
        : "no";
  const dpiaCriteria =
    1 + // every AI tool counts as "innovative use of new technology"
    [
      hasAny(answers.purposes, SCORING),
      answers.decision_about_people === "automated",
      hasAny(answers.data_categories, SENSITIVE),
      answers.scale === "large",
      hasAny(answers.affected_groups, ["children", "vulnerable"]),
    ].filter(Boolean).length;
  const unknownFields = unknownFieldsOf(answers, personalData, options.coreOnly ?? false);

  const facts: Facts = {
    ...answers,
    tool: answers.tool.name,
    role,
    risk_class: riskClass,
    is_public: isPublic ? "yes" : "no",
    national,
    se_public: isPublic && national === "se" ? "yes" : "no",
    personal_data: personalData,
    dpia_criteria: dpiaCriteria,
    unknown_count: unknownFields.length,
  };

  // Fixed order: EU base, national pack, sector packs, own policy. Packs only ever add rules,
  // so the base result never changes when another pack loads.
  const packs: PackId[] = ["base"];
  if (national === "se") packs.push("national_se");
  if (isPublic) packs.push("public_sector");
  if (hasAny(answers.purposes, ["recruitment", "worker_management"])) packs.push("hr");
  if (answers.purposes.includes("education_assessment") || answers.affected_groups.includes("children"))
    packs.push("schools");
  if (policyIds.length > 0 || ownRules.length > 0) packs.push("policy");

  const eligible = allRules.filter((rule) => packs.includes(rule.pack) && usesPolicy(rule));
  facts["has_amber"] = eligible.some((rule) => rule.id !== "REC-PILOT" && rule.then.light === "amber" && matches(rule.when, facts)) ? "yes" : "no";

  const fired: FiredRule[] = eligible.filter((rule) => matches(rule.when, facts)).map((rule) => ({
    ...rule,
    stale: today.getTime() - new Date(rule.reviewed).getTime() > STALE_AFTER_MS,
    done: canTick(rule) && doneIds.includes(rule.id),
  }));

  const open = fired.filter((rule) => !rule.done);
  const light = open.reduce<Light>(
    (worst, rule) => (RANK[rule.then.light] > RANK[worst] ? rule.then.light : worst),
    "green",
  );

  const openSteps =
    open.filter((rule) => rule.then.light !== "green" && rule.id !== "UNKNOWNS").length +
    unknownFields.length;

  const dataGuide = DATA_GUIDE.flatMap(({ id, label, examples, levels }) => {
    const level = levels.find((l) => matches(l.when, facts));
    return level ? [{ id, label, examples, light: level.light, text: level.text }] : [];
  });

  return { light, role, riskClass, packs, fired, unknownFields, openSteps, dataGuide };
}
