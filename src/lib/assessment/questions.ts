import { FIELD_VALUES, type Answers, type FieldKey } from "./schema";

export interface Question {
  field: FieldKey;
  kind: "single" | "multi";
  title: string;
  why: string;
  options: { value: string; label: string }[];
  /** Multi only: choosing this option clears the others, and the other way round. */
  exclusive?: string;
  /** Vendor detail a buyer rarely knows by heart: read from the vendor's text or filled in later, never a wizard screen. */
  vendorDetail?: true;
}

const DONT_KNOW = { value: "unknown", label: "Don't know" };

export const QUESTIONS: Question[] = [
  {
    field: "org_type",
    kind: "single",
    title: "What kind of organisation are you?",
    why: "Public bodies have extra duties.",
    options: [
      { value: "company", label: "Company" },
      { value: "startup", label: "Startup" },
      { value: "public_authority", label: "Public authority" },
      { value: "other_public", label: "Other public body" },
      DONT_KNOW,
    ],
  },
  {
    field: "involvement",
    kind: "single",
    title: "Are you buying a ready tool, adapting one, or building your own?",
    why: "Decides whether you count as a user or as a provider of the AI system.",
    options: [
      { value: "use_as_is", label: "Use it as it is" },
      { value: "customise", label: "Customise or fine-tune it" },
      { value: "build", label: "Build our own" },
      { value: "rebrand", label: "Put our own name on it" },
      DONT_KNOW,
    ],
  },
  {
    field: "purposes",
    kind: "multi",
    title: "What will you use it for?",
    why: "The law classifies AI by what it is used for, not by the technology.",
    options: [
      { value: "writing_assist", label: "Writing and summarising" },
      { value: "customer_chat", label: "Customer chat or support" },
      { value: "recruitment", label: "Hiring" },
      { value: "worker_management", label: "Managing or monitoring staff" },
      { value: "credit_scoring", label: "Credit scoring" },
      { value: "insurance_pricing", label: "Life or health insurance pricing" },
      { value: "education_assessment", label: "Grading or assessing students" },
      { value: "essential_public_services", label: "Access to public services or benefits" },
      { value: "law_enforcement", label: "Law enforcement" },
      { value: "migration", label: "Migration or border control" },
      { value: "justice", label: "Courts and justice" },
      { value: "critical_infrastructure", label: "Critical infrastructure" },
      { value: "biometric_id", label: "Identifying people by face or voice" },
      { value: "emotion_recognition", label: "Reading people's emotions" },
      { value: "social_scoring", label: "Scoring people's behaviour" },
      { value: "other", label: "Something else" },
    ],
  },
  {
    field: "decision_about_people",
    kind: "single",
    title: "Will it make or prepare decisions about specific people?",
    why: "Decisions about individuals raise the risk, especially without a person involved.",
    options: [
      { value: "none", label: "No" },
      { value: "supports_human", label: "It supports a person who decides" },
      { value: "automated", label: "It decides automatically" },
      DONT_KNOW,
    ],
  },
  {
    field: "affected_groups",
    kind: "multi",
    title: "Who is affected?",
    why: "Children and vulnerable people get stronger protection.",
    options: [
      { value: "staff", label: "Staff" },
      { value: "customers", label: "Customers" },
      { value: "citizens", label: "Citizens" },
      { value: "children", label: "Children" },
      { value: "vulnerable", label: "Vulnerable groups" },
    ],
  },
  {
    field: "public_interaction",
    kind: "multi",
    title: "Will people talk to it or see content it makes?",
    why: "People must be told when they meet AI.",
    exclusive: "internal_only",
    options: [
      { value: "chatbot_public", label: "A chatbot the public talks to" },
      { value: "publishes_generated_content", label: "We publish text, images or audio it makes" },
      { value: "deepfake", label: "Realistic fake images, audio or video of people" },
      { value: "internal_only", label: "Internal use only" },
    ],
  },
  {
    field: "data_categories",
    kind: "multi",
    title: "What data goes in?",
    why: "Personal and sensitive data bring data protection duties.",
    exclusive: "no_personal",
    options: [
      { value: "no_personal", label: "No personal data" },
      { value: "personal", label: "Personal data (names, emails, etc.)" },
      { value: "special_category", label: "Sensitive (health, ethnicity, union, etc.)" },
      { value: "biometric", label: "Biometric (face, voice, fingerprint)" },
      { value: "criminal", label: "Criminal records" },
      { value: "classified", label: "Classified or secret" },
    ],
  },
  {
    field: "data_location",
    kind: "single",
    title: "Where is data stored and processed?",
    why: "Sending personal data outside the EU needs a legal basis.",
    options: [{ value: "eu", label: "In the EU" }, { value: "non_eu", label: "Outside the EU" }, DONT_KNOW],
  },
  {
    field: "vendor_trains_on_data",
    kind: "single",
    title: "Does the vendor train its AI on your data?",
    why: "Training on your data is a new use you would have to justify.",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "opt_out", label: "Yes, but we can opt out" },
      DONT_KNOW,
    ],
  },
  {
    field: "dpa_signed",
    kind: "single",
    title: "Is there a signed agreement about how the vendor handles your data?",
    why: "Often called a data processing agreement (DPA). Required whenever a vendor handles personal data for you.",
    options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, DONT_KNOW],
  },
  {
    field: "vendor_staff_access",
    kind: "single",
    vendorDetail: true,
    title: "Can the vendor's staff read what you put in?",
    why: "Letting someone else read the information can count as sharing it.",
    options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, DONT_KNOW],
  },
  {
    field: "retention",
    kind: "single",
    vendorDetail: true,
    title: "How long does the vendor keep your data?",
    why: "Personal data may not be kept longer than needed.",
    options: [
      { value: "not_stored", label: "Not kept after the answer" },
      { value: "up_to_30_days", label: "Up to 30 days" },
      { value: "up_to_1_year", label: "Up to a year" },
      { value: "longer", label: "Longer, or no set limit" },
      DONT_KNOW,
    ],
  },
  {
    field: "vendor_jurisdiction",
    kind: "single",
    vendorDetail: true,
    title: "Which country's law is the vendor under?",
    why: "A vendor's home country can demand access to data, wherever it is stored.",
    options: [
      { value: "eu", label: "An EU or EEA country" },
      { value: "us", label: "The United States" },
      { value: "other", label: "Another country" },
      DONT_KNOW,
    ],
  },
  {
    field: "subprocessors",
    kind: "single",
    vendorDetail: true,
    title: "Do other companies handle your data for the vendor?",
    why: "Subcontractors get access too, and where they are counts.",
    options: [
      { value: "none", label: "No" },
      { value: "eu_only", label: "Yes, all in the EU" },
      { value: "outside_eu", label: "Yes, some outside the EU" },
      DONT_KNOW,
    ],
  },
  {
    field: "gpai_code_signed",
    kind: "single",
    vendorDetail: true,
    title: "Has the maker of the AI model signed the EU code of practice?",
    why: "The General-Purpose AI Code of Practice is voluntary. A good sign, not a requirement for you.",
    options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, DONT_KNOW],
  },
  {
    field: "vendor_terms",
    kind: "single",
    vendorDetail: true,
    title: "Has the vendor published how it handles your data?",
    why: "A vendor with no privacy policy or data terms gives you nothing to rely on.",
    options: [
      { value: "published", label: "Yes, terms are published" },
      { value: "not_found", label: "No terms found" },
      DONT_KNOW,
    ],
  },
  {
    field: "scale",
    kind: "single",
    title: "Roughly how many people will it affect?",
    why: "Large-scale use is one trigger for an impact assessment.",
    options: [
      { value: "small", label: "Fewer than 100" },
      { value: "medium", label: "100 to 10,000" },
      { value: "large", label: "More than 10,000" },
      DONT_KNOW,
    ],
  },
  {
    field: "human_override",
    kind: "single",
    title: "Can a person check and override what it produces?",
    why: "Human oversight is a core safeguard.",
    options: [
      { value: "always", label: "Always" },
      { value: "sometimes", label: "Sometimes" },
      { value: "never", label: "No" },
      DONT_KNOW,
    ],
  },
];

/** "Don't know" never blocks: each unknown fact becomes one of these to-dos. */
export const UNKNOWN_TODO: Record<FieldKey, string> = {
  country: "Say which country your organisation is in",
  org_type: "Find out what kind of organisation you count as",
  involvement: "Decide whether you buy the tool as it is, adapt it or build your own",
  purposes: "Write down what the tool will be used for",
  decision_about_people: "Find out whether it will make or prepare decisions about people",
  affected_groups: "List who is affected",
  public_interaction: "Find out whether the public will talk to it or see what it makes",
  data_categories: "Find out what data goes in",
  data_location: "Ask the vendor where data is stored",
  vendor_trains_on_data: "Ask the vendor whether it trains its AI on your data",
  dpa_signed: "Ask Legal whether an agreement with the vendor about your data is signed",
  vendor_staff_access: "Ask the vendor whether its staff can read what you put in",
  retention: "Ask the vendor how long it keeps your data",
  vendor_jurisdiction: "Find out which country's law the vendor is under",
  subprocessors: "Ask the vendor which other companies handle your data",
  gpai_code_signed: "Ask the vendor whether the AI model's maker has signed the EU code of practice",
  vendor_terms: "Ask the vendor for its privacy policy and data terms",
  scale: "Estimate how many people it affects",
  human_override: "Find out whether a person can check and override the output",
};

/** On the result, each unknown fact is one plain question, ready to send to the vendor. */
export const ASK_QUESTION: Record<FieldKey, string> = {
  country: "Which country is our organisation in?",
  org_type: "What kind of organisation are we?",
  involvement: "Do we use the tool as it is, adapt it or build our own?",
  purposes: "What will the tool be used for?",
  decision_about_people: "Will the tool make or prepare decisions about people?",
  affected_groups: "Who is affected by what the tool produces?",
  public_interaction: "Will the public talk to the tool or see what it makes?",
  data_categories: "What types of personal data will the tool process?",
  data_location: "Where is our data stored and processed? Is any of it processed outside the EU?",
  vendor_trains_on_data: "Do you use our data to train or improve your models? Can we opt out?",
  dpa_signed: "Can you provide a data processing agreement (GDPR art. 28) for us to sign?",
  vendor_staff_access: "Can your staff read what we put into the tool?",
  retention: "How long do you keep our data?",
  vendor_jurisdiction: "Which country's law is your company under?",
  subprocessors: "Which other companies handle our data for you, and where are they?",
  gpai_code_signed: "Has the maker of the AI model signed the EU code of practice for general-purpose AI?",
  vendor_terms: "Can you send us your privacy policy and data terms?",
  scale: "Roughly how many people will the tool affect?",
  human_override: "Can a human always review and override the tool's output?",
};

/** The step-by-step form stays short; vendor details show up in the check screen and the data card. */
// The organisation type is asked up front, before the description, so it is not a wizard screen.
export const WIZARD_QUESTIONS = QUESTIONS.filter((q) => !q.vendorDetail && q.field !== "org_type");

/**
 * Asked one at a time after the description, when it did not answer them. Only facts about the
 * organisation's own use: where the vendor keeps data and whether it trains come from the vendor check.
 */
export const FOLLOW_UP_FIELDS: readonly FieldKey[] = ["purposes", "affected_groups", "public_interaction", "decision_about_people",
  "human_override", "data_categories", "scale", "dpa_signed"];
export function followUpFields(answers: Answers, skipped: readonly FieldKey[] = []): FieldKey[] {
  return FOLLOW_UP_FIELDS.filter((field) => {
    const value: string | readonly string[] = answers[field];
    return !skipped.includes(field) && (typeof value === "string" ? value === "unknown" : value.length === 0);
  });
}

export function questionFor(field: FieldKey): Question | undefined {
  return QUESTIONS.find((q) => q.field === field);
}

export function labelFor(field: FieldKey, value: string): string {
  return questionFor(field)?.options.find((o) => o.value === value)?.label ?? value;
}

/**
 * The one place where labels and values meet. Takes what was written for a field, an option's
 * value or its label, and returns the form's exact value, or undefined when it is neither.
 */
export function optionValue(field: FieldKey, raw: string): string | undefined {
  const wanted = raw.trim().toLowerCase();
  const allowed: readonly string[] = FIELD_VALUES[field];
  const byLabel = questionFor(field)?.options.find((o) => o.label.toLowerCase() === wanted)?.value;
  return allowed.find((v) => v.toLowerCase() === wanted) ?? (byLabel !== undefined && allowed.includes(byLabel) ? byLabel : undefined);
}
