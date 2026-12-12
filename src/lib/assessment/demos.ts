import { emptyAnswers, type Answers } from "./schema";

export const ORGANISATION_CHOICES = [
  { value: "public_authority", label: "Municipality / authority" },
  { value: "company", label: "Company" }, { value: "startup", label: "Startup" },
] as const;

export const initialDemoAnswers = (): Answers => ({ ...emptyAnswers(), involvement: "use_as_is" });

export const MUNICIPAL_POLICY_IDS = ["POL-NO-TRAINING", "POL-APPROVED-VENDORS", "POL-IT-APPROVAL"];
export const demoPolicyIds = (answers: Answers): string[] => answers.country === "SE" &&
  (answers.org_type === "public_authority" || answers.org_type === "other_public") ? [...MUNICIPAL_POLICY_IDS] : [];

export const CORE_FIELDS = ["org_type", "purposes", "decision_about_people", "affected_groups", "public_interaction", "data_categories", "data_location", "vendor_trains_on_data", "dpa_signed", "human_override"] as const;

const base: Answers = {
  ...emptyAnswers(), country: "SE", org_type: "company", involvement: "use_as_is",
  decision_about_people: "none", affected_groups: ["staff"], public_interaction: ["internal_only"],
  human_override: "always",
};

export const DEMOS: { id: string; label: string; description: string; answers: Answers }[] = [
  {
    id: "chatbot", label: "Citizen-service chatbot",
    description: "Exempelkommun wants to procure an AI chatbot for citizen services.",
    answers: { ...base, org_type: "public_authority", tool: { name: "Citizen chatbot", vendor: "Demo vendor" },
      purposes: ["customer_chat"], affected_groups: ["citizens"], public_interaction: ["chatbot_public"],
      data_categories: ["personal"], data_location: "unknown", vendor_trains_on_data: "yes", dpa_signed: "unknown" },
  },
  {
    id: "hr", label: "Sort job applications",
    description: "HR wants to use AI to sort job applications. A person makes the final decision.",
    answers: { ...base, tool: { name: "Recruitment assistant", vendor: "Demo vendor" }, purposes: ["recruitment"],
      decision_about_people: "supports_human", data_categories: ["personal"], data_location: "non_eu",
      vendor_trains_on_data: "no", dpa_signed: "no" },
  },
  {
    id: "writing", label: "Draft press releases",
    description: "Communications wants to use AI to draft press releases from public information. No personal data goes in.",
    answers: { ...base, tool: { name: "Writing assistant", vendor: "Demo vendor" }, purposes: ["writing_assist"],
      data_categories: ["no_personal"], data_location: "eu", vendor_trains_on_data: "no", dpa_signed: "yes" },
  },
];