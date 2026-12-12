import { z } from "zod";

// Bump when a field or enum value changes: the form, the AI prompt and the rules change together.
export const SCHEMA_VERSION = "2.1.0";

// EU and EEA member states by ISO code, plus "non_eu" for everything else.
export const EU_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT",
  "LV", "LI", "LT", "LU", "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
] as const;
export const COUNTRIES = [...EU_COUNTRIES, "non_eu", "unknown"] as const;
export type Country = (typeof COUNTRIES)[number];
export const ORG_TYPES = ["company", "startup", "public_authority", "other_public", "unknown"] as const;
export const INVOLVEMENTS = ["use_as_is", "customise", "build", "rebrand", "unknown"] as const;
export const PURPOSES = [
  "writing_assist",
  "customer_chat",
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
  "social_scoring",
  "other",
] as const;
export const DECISIONS = ["none", "supports_human", "automated", "unknown"] as const;
export const AFFECTED_GROUPS = ["staff", "customers", "citizens", "children", "vulnerable"] as const;
export const PUBLIC_INTERACTIONS = [
  "chatbot_public",
  "publishes_generated_content",
  "deepfake",
  "internal_only",
] as const;
export const DATA_CATEGORIES = [
  "no_personal",
  "personal",
  "special_category",
  "biometric",
  "criminal",
  "classified",
] as const;
export const DATA_LOCATIONS = ["eu", "non_eu", "unknown"] as const;
export const VENDOR_TRAINING = ["yes", "no", "opt_out", "unknown"] as const;
export const YES_NO_UNKNOWN = ["yes", "no", "unknown"] as const;
export const SCALES = ["small", "medium", "large", "unknown"] as const;
// Vendor facts for the data card. Usually read from the vendor's own documents.
export const RETENTIONS = ["not_stored", "up_to_30_days", "up_to_1_year", "longer", "unknown"] as const;
export const JURISDICTIONS = ["eu", "us", "other", "unknown"] as const;
export const SUBPROCESSORS = ["none", "eu_only", "outside_eu", "unknown"] as const;
// Whether the vendor publishes a privacy policy or data terms at all: from the tool catalog, a web lookup or the user.
export const VENDOR_TERMS = ["published", "not_found", "unknown"] as const;
export const HUMAN_OVERRIDES = ["always", "sometimes", "never", "unknown"] as const;

export const answersSchema = z.object({
  country: z.enum(COUNTRIES),
  org_type: z.enum(ORG_TYPES),
  tool: z.object({ name: z.string(), vendor: z.string().nullable() }),
  involvement: z.enum(INVOLVEMENTS),
  purposes: z.array(z.enum(PURPOSES)),
  decision_about_people: z.enum(DECISIONS),
  affected_groups: z.array(z.enum(AFFECTED_GROUPS)),
  public_interaction: z.array(z.enum(PUBLIC_INTERACTIONS)),
  data_categories: z.array(z.enum(DATA_CATEGORIES)),
  data_location: z.enum(DATA_LOCATIONS),
  vendor_trains_on_data: z.enum(VENDOR_TRAINING),
  dpa_signed: z.enum(YES_NO_UNKNOWN),
  vendor_staff_access: z.enum(YES_NO_UNKNOWN),
  retention: z.enum(RETENTIONS),
  vendor_jurisdiction: z.enum(JURISDICTIONS),
  subprocessors: z.enum(SUBPROCESSORS),
  gpai_code_signed: z.enum(YES_NO_UNKNOWN),
  vendor_terms: z.enum(VENDOR_TERMS),
  scale: z.enum(SCALES),
  human_override: z.enum(HUMAN_OVERRIDES),
});

export type Answers = z.infer<typeof answersSchema>;
export type FieldKey = Exclude<keyof Answers, "tool">;

export const FIELD_KEYS = [
  "country",
  "org_type",
  "involvement",
  "purposes",
  "decision_about_people",
  "affected_groups",
  "public_interaction",
  "data_categories",
  "data_location",
  "vendor_trains_on_data",
  "dpa_signed",
  "vendor_staff_access",
  "retention",
  "vendor_jurisdiction",
  "subprocessors",
  "gpai_code_signed",
  "vendor_terms",
  "scale",
  "human_override",
] as const satisfies readonly FieldKey[];

/**
 * `source` is set when the quote does not come from the user's description: "vendor" for vendor text
 * the user supplied, "catalog" for the reviewed tool catalog, "web" for a page found by the lookup.
 */
export type EvidenceSource = "vendor" | "catalog" | "web";
/** `inferred`: AI concluded it from context rather than reading it outright, so the user must confirm it. */
export type Evidence = Partial<Record<FieldKey, { quote: string; confidence: number; source?: EvidenceSource; url?: string; inferred?: boolean }>>;

/** The one list of allowed values per field: the form, the saved answers and the AI's JSON schema all use it. */
export const FIELD_VALUES = {
  country: COUNTRIES, org_type: ORG_TYPES, involvement: INVOLVEMENTS, purposes: PURPOSES,
  decision_about_people: DECISIONS, affected_groups: AFFECTED_GROUPS, public_interaction: PUBLIC_INTERACTIONS,
  data_categories: DATA_CATEGORIES, data_location: DATA_LOCATIONS, vendor_trains_on_data: VENDOR_TRAINING,
  dpa_signed: YES_NO_UNKNOWN, vendor_staff_access: YES_NO_UNKNOWN, retention: RETENTIONS,
  vendor_jurisdiction: JURISDICTIONS, subprocessors: SUBPROCESSORS, gpai_code_signed: YES_NO_UNKNOWN,
  vendor_terms: VENDOR_TERMS, scale: SCALES, human_override: HUMAN_OVERRIDES,
} as const satisfies Record<FieldKey, readonly string[]>;
/** Fields that take a list; an empty list means "don't know". */
export const MULTI_FIELDS: readonly FieldKey[] = ["purposes", "affected_groups", "public_interaction", "data_categories"];

export function emptyAnswers(): Answers {
  return {
    country: "unknown",
    org_type: "unknown",
    tool: { name: "", vendor: null },
    involvement: "unknown",
    purposes: [],
    decision_about_people: "unknown",
    affected_groups: [],
    public_interaction: [],
    data_categories: [],
    data_location: "unknown",
    vendor_trains_on_data: "unknown",
    dpa_signed: "unknown",
    vendor_staff_access: "unknown",
    retention: "unknown",
    vendor_jurisdiction: "unknown",
    subprocessors: "unknown",
    gpai_code_signed: "unknown",
    vendor_terms: "unknown",
    scale: "unknown",
    human_override: "unknown",
  };
}
