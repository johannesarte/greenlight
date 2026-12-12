import type { FieldKey } from "./schema";

export interface Question {
  field: FieldKey;
  kind: "single" | "multi";
  title: string;
  why: string;
  options: { value: string; label: string }[];
  /** Multi only: choosing this option clears the others, and the other way round. */
  exclusive?: string;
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
    title: "Is there a signed data processing agreement (DPA)?",
    why: "Required whenever a vendor handles personal data for you.",
    options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, DONT_KNOW],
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

export function questionFor(field: FieldKey): Question | undefined {
  return QUESTIONS.find((q) => q.field === field);
}

export function labelFor(field: FieldKey, value: string): string {
  return questionFor(field)?.options.find((o) => o.value === value)?.label ?? value;
}
