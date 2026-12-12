import { describe, expect, it } from "vitest";
import { DEMOS, MUNICIPAL_POLICY_IDS, initialDemoAnswers, ORGANISATION_CHOICES, demoPolicyIds } from "@/lib/assessment/demos";
import { assess } from "@/lib/assessment/engine";
import { emptyAnswers, type Answers } from "@/lib/assessment/schema";
import { CYCLE_MS } from "@/components/assessment/ExamplePreview";
import { saveCheck, loadCheck } from "@/lib/saved-check";

const safe: Answers = { ...emptyAnswers(), country: "SE", org_type: "company", involvement: "use_as_is",
  purposes: ["writing_assist"], decision_about_people: "none", affected_groups: ["staff"],
  public_interaction: ["internal_only"], data_categories: ["no_personal"], data_location: "eu",
  vendor_trains_on_data: "no", dpa_signed: "yes", human_override: "always" };
const run = (change: Partial<Answers> = {}, policyIds: readonly string[] = [], doneIds: string[] = []) =>
  assess({ ...safe, ...change }, { coreOnly: true, policyIds, doneIds });
const fired = (id: string, change: Partial<Answers>, policyIds: readonly string[] = []) =>
  run(change, policyIds).fired.find((r) => r.id === id);

describe("Greenlight hand-written demo rules", () => {
  it.each(["social_scoring", "emotion_recognition"] as const)("AIA-PROHIBITED stops %s", (purpose) => {
    expect(fired("AIA-PROHIBITED", { purposes: [purpose] })?.then.light).toBe("red");
  });
  it.each(["recruitment", "worker_management", "credit_scoring", "education_assessment", "essential_public_services", "biometric_id"] as const)("AIA-HIGHRISK requires measures for %s", (purpose) => {
    const rule = fired("AIA-HIGHRISK", { purposes: [purpose] });
    expect(rule?.then.light).toBe("amber");
    expect(rule?.article).toBe("Art. 26, Annex III");
    expect(rule?.then.obligation).toContain("six months");
  });
  it("AIA-FRIA applies to a public body's high-risk use", () => {
    expect(fired("AIA-FRIA", { org_type: "public_authority", purposes: ["recruitment"] })?.then.light).toBe("amber");
    expect(fired("AIA-FRIA", { org_type: "company", purposes: ["recruitment"] })).toBeUndefined();
  });
  it("AIA-TRANSPARENCY adds a green note for a public chatbot", () => {
    expect(fired("AIA-TRANSPARENCY", { public_interaction: ["chatbot_public"] })?.then.light).toBe("green");
  });
  it("AIA-LITERACY always adds staff training", () => {
    expect(fired("AIA-LITERACY", {})?.then.light).toBe("green");
    expect(fired("AIA-LITERACY", {})?.article).toBe("Art. 4");
  });
  it("GDPR-DPA needs an agreement for personal data", () => {
    expect(fired("GDPR-DPA", { data_categories: ["personal"], dpa_signed: "no" })?.then.light).toBe("amber");
    expect(fired("GDPR-DPA", { data_categories: ["personal"], dpa_signed: "yes" })).toBeUndefined();
  });
  it("GDPR-TRANSFER applies to personal data not stored in the EU", () => {
    expect(fired("GDPR-TRANSFER", { data_categories: ["personal"], data_location: "non_eu" })?.then.light).toBe("amber");
    expect(fired("GDPR-TRANSFER", { data_categories: ["personal"], data_location: "eu" })).toBeUndefined();
  });
  it("GDPR-SPECIAL requires measures for special category data", () => {
    expect(fired("GDPR-SPECIAL", { data_categories: ["special_category"] })?.then.light).toBe("amber");
  });
  it("GDPR-ART22 stops automation without an always-available human override", () => {
    expect(fired("GDPR-ART22", { decision_about_people: "automated", human_override: "never" })?.then.light).toBe("red");
    expect(fired("GDPR-ART22", { decision_about_people: "automated", human_override: "always" })).toBeUndefined();
  });
  it("GDPR-TRAINING requires measures when a vendor trains on personal data", () => {
    expect(fired("GDPR-TRAINING", { data_categories: ["personal"], vendor_trains_on_data: "yes" })?.then.light).toBe("amber");
  });
  it("SE-CLASSIFIED stops classified data for any Swedish organisation", () => {
    expect(fired("SE-CLASSIFIED", { data_categories: ["classified"] })?.then.light).toBe("red");
    expect(fired("SE-CLASSIFIED", { country: "DE", data_categories: ["classified"] })).toBeUndefined();
  });
  it("SE-SECRECY requires a secrecy check for public bodies sharing personal data", () => {
    expect(fired("SE-SECRECY", { org_type: "public_authority", data_categories: ["personal"] })?.then.light).toBe("amber");
  });
  it("REC-PILOT fires for any amber requirement but never changes the light", () => {
    const result = run({ dpa_signed: "no", data_categories: ["personal"] });
    expect(result.fired.find((r) => r.id === "REC-PILOT")?.then.light).toBe("green");
    expect(run().fired.some((r) => r.id === "REC-PILOT")).toBe(false);
  });
  it("the citizen-training policy is red and cannot be ticked away", () => {
    const change: Partial<Answers> = { affected_groups: ["citizens"], vendor_trains_on_data: "yes" };
    expect(fired("POL-NO-TRAINING", change, MUNICIPAL_POLICY_IDS)?.then.light).toBe("red");
    expect(run(change, MUNICIPAL_POLICY_IDS, ["POL-NO-TRAINING"]).light).toBe("red");
    expect(fired("POL-NO-TRAINING", { vendor_trains_on_data: "yes", affected_groups: ["staff"] }, MUNICIPAL_POLICY_IDS)).toBeUndefined();
  });
  it("the approved-vendor policy requires confirmation", () => {
    expect(fired("POL-APPROVED-VENDORS", {}, MUNICIPAL_POLICY_IDS)?.then.light).toBe("amber");
  });
  it("the IT-manager policy requires approval", () => {
    expect(fired("POL-IT-APPROVAL", {}, MUNICIPAL_POLICY_IDS)?.then.light).toBe("amber");
  });
  it.each(["country", "org_type", "decision_about_people", "data_location", "vendor_trains_on_data", "dpa_signed", "human_override"] as const)("an unknown %s remains amber even if ticked", (field) => {
    const result = run({ [field]: "unknown" }, [], ["UNKNOWNS"]);
    expect(result.light).toBe("amber"); expect(result.unknownFields).toContain(field);
  });
  it.each(["purposes", "affected_groups", "public_interaction", "data_categories"] as const)("an unknown %s list remains amber", (field) => {
    expect(run({ [field]: [] }).unknownFields).toContain(field);
    expect(run({ [field]: [] }).light).toBe("amber");
  });
  it("ticking all measures recalculates amber to green", () => {
    const change: Partial<Answers> = { data_categories: ["personal"], dpa_signed: "no", data_location: "non_eu" };
    expect(run(change).light).toBe("amber");
    expect(run(change, [], ["GDPR-DPA", "GDPR-TRANSFER"]).light).toBe("green");
  });
  it("scenario A is red with policy and amber without it", () => {
    const demo = DEMOS.find((d) => d.id === "chatbot"); if (!demo) throw new Error("Missing scenario A");
    expect(run(demo.answers, MUNICIPAL_POLICY_IDS).light).toBe("red");
    expect(run(demo.answers).light).toBe("amber");
  });
  it("scenario B is amber", () => {
    const demo = DEMOS.find((d) => d.id === "hr"); if (!demo) throw new Error("Missing scenario B");
    expect(run(demo.answers).light).toBe("amber");
  });
  it("scenario C is green", () => {
    const demo = DEMOS.find((d) => d.id === "writing"); if (!demo) throw new Error("Missing scenario C");
    expect(run(demo.answers).light).toBe("green");
  });
  it("saves answers, the document name, reached steps and confirmations in the browser", () => {
    saveCheck({ answers: safe, text: "Write a press release", vendorDoc: { name: "vendor.pdf" }, evidence: {}, formMode: "review", reached: 4, doneIds: ["GDPR-DPA"], countrySelected: true });
    expect(loadCheck()).toMatchObject({ answers: safe, text: "Write a press release", vendorDoc: { name: "vendor.pdf" }, reached: 4, doneIds: ["GDPR-DPA"], countrySelected: true });
  });
  it("the Swedish example policy is not applied to public bodies in other countries", () => {
    expect(demoPolicyIds({ ...safe, country: "DE", org_type: "public_authority" })).toEqual([]);
    expect(demoPolicyIds({ ...safe, country: "SE", org_type: "public_authority" })).toEqual(MUNICIPAL_POLICY_IDS);
  });
  it("organisation choices contain only known organisation types", () => {
    expect(ORGANISATION_CHOICES.map((o) => o.value)).toEqual(["public_authority", "company", "startup"]);
  });
  it("starts with no preselected country", () => {
    expect(initialDemoAnswers().country).toBe("unknown");
  });
  it("cycles the background example faster than six seconds", () => {
    expect(CYCLE_MS).toBe(3500);
  });
});