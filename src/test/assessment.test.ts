import { describe, expect, it } from "vitest";

import { assess } from "@/lib/assessment/engine";
import { emptyAnswers, type Answers } from "@/lib/assessment/schema";
import { validateExtraction } from "@/lib/assessment/validate";

const TODAY = new Date("2026-12-12");
const ids = (a: ReturnType<typeof assess>) => a.fired.map((r) => r.id);
const make = (over: Partial<Answers>): Answers => ({ ...emptyAnswers(), ...over });

// Safe baseline: a company using a writing tool internally with no personal data.
const SAFE = make({
  org_type: "company",
  involvement: "use_as_is",
  purposes: ["writing_assist"],
  decision_about_people: "none",
  affected_groups: ["staff"],
  public_interaction: ["internal_only"],
  data_categories: ["no_personal"],
  scale: "small",
  human_override: "always",
});

describe("rule engine", () => {
  it("is green when nothing is risky and nothing is unknown", () => {
    const result = assess(SAFE, { today: TODAY });
    expect(result.light).toBe("green");
    expect(result.packs).toEqual(["base"]);
    expect(ids(result)).toContain("AIA-LITERACY");
  });

  it("is never green while a key fact is unknown", () => {
    const result = assess(emptyAnswers(), { today: TODAY });
    expect(result.light).toBe("amber");
    expect(ids(result)).toContain("UNKNOWNS");
  });

  it("HR sorting job applications with ChatGPT is amber and high-risk", () => {
    const hr = make({
      ...SAFE,
      purposes: ["recruitment"],
      decision_about_people: "supports_human",
      affected_groups: ["customers"],
      data_categories: ["personal"],
    });
    const result = assess(hr, { today: TODAY });
    expect(result.light).toBe("amber");
    expect(result.role).toBe("deployer");
    expect(result.riskClass).toBe("high_risk");
    expect(result.packs).toContain("hr");
    expect(ids(result)).toEqual(
      expect.arrayContaining(["AIA-HIGHRISK-DEPLOYER", "GDPR-DPA", "GDPR-TRANSFER", "GDPR-DPIA", "UNKNOWNS"]),
    );

    const withPolicy = assess(hr, { today: TODAY, policyIds: ["POL-IT-APPROVAL"] });
    expect(withPolicy.light).toBe("amber");
    expect(ids(withPolicy)).toContain("POL-IT-APPROVAL");
  });

  it("a public authority's citizen chatbot turns red when policy bans training on citizen data", () => {
    const chatbot = make({
      ...SAFE,
      org_type: "public_authority",
      purposes: ["customer_chat", "essential_public_services"],
      affected_groups: ["citizens"],
      public_interaction: ["chatbot_public"],
      data_categories: ["personal"],
      data_location: "eu",
      vendor_trains_on_data: "yes",
      dpa_signed: "yes",
      scale: "large",
    });
    const result = assess(chatbot, { today: TODAY });
    expect(result.light).toBe("amber");
    expect(result.packs).toContain("public_sector");
    expect(ids(result)).toEqual(
      expect.arrayContaining(["AIA-FRIA", "GDPR-DPIA", "FRIA-DPIA-MERGE", "AIA-TRANSPARENCY", "SE-SECRECY"]),
    );

    const withPolicy = assess(chatbot, { today: TODAY, policyIds: ["POL-NO-TRAINING"] });
    expect(withPolicy.light).toBe("red");
    expect(withPolicy.fired.find((r) => r.id === "POL-NO-TRAINING")?.then.fix).toMatch(/opt-out/);
  });

  it("a startup using ChatGPT for support loads the base pack only", () => {
    const startup = make({
      ...SAFE,
      org_type: "startup",
      purposes: ["customer_chat"],
      affected_groups: ["customers"],
      data_categories: ["personal"],
      data_location: "non_eu",
      vendor_trains_on_data: "no",
      dpa_signed: "no",
    });
    const result = assess(startup, { today: TODAY });
    expect(result.packs).toEqual(["base"]);
    expect(result.light).toBe("amber");
    expect(result.riskClass).toBe("minimal");
    expect(ids(result)).toEqual(expect.arrayContaining(["GDPR-DPA", "GDPR-TRANSFER"]));
    expect(ids(result)).not.toContain("GDPR-DPIA");
  });

  it("prohibited purposes are red", () => {
    expect(assess(make({ ...SAFE, purposes: ["social_scoring"] }), { today: TODAY }).light).toBe("red");
    const emotion = assess(make({ ...SAFE, purposes: ["emotion_recognition"] }), { today: TODAY });
    expect(emotion.riskClass).toBe("prohibited"); // staff are affected: emotion recognition at work
  });

  it("automated decisions are red unless a person can always override", () => {
    const auto = make({ ...SAFE, decision_about_people: "automated", human_override: "sometimes" });
    expect(assess(auto, { today: TODAY }).light).toBe("red");
    expect(assess({ ...auto, human_override: "always" }, { today: TODAY }).light).toBe("amber");
  });

  it("sensitive data is red without a data processing agreement", () => {
    const health = make({ ...SAFE, data_categories: ["special_category"], data_location: "eu", vendor_trains_on_data: "no" });
    expect(assess({ ...health, dpa_signed: "no" }, { today: TODAY }).light).toBe("red");
    expect(assess({ ...health, dpa_signed: "yes" }, { today: TODAY }).light).toBe("amber");
  });

  it("internal policy can only make the result stricter", () => {
    const rank = { green: 0, amber: 1, red: 2 };
    const all = ["POL-NO-TRAINING", "POL-EU-ONLY", "POL-NO-SENSITIVE", "POL-IT-APPROVAL"];
    for (const answers of [SAFE, emptyAnswers(), make({ ...SAFE, purposes: ["social_scoring"] })]) {
      const without = assess(answers, { today: TODAY });
      const withAll = assess(answers, { today: TODAY, policyIds: all });
      expect(rank[withAll.light]).toBeGreaterThanOrEqual(rank[without.light]);
      expect(ids(withAll)).toEqual(expect.arrayContaining(ids(without)));
    }
  });

  it("flags rules not reviewed for more than six months", () => {
    expect(assess(SAFE, { today: TODAY }).fired.every((r) => !r.stale)).toBe(true);
    expect(assess(SAFE, { today: new Date("2027-08-01") }).fired.every((r) => r.stale)).toBe(true);
  });
});

describe("AI reading check", () => {
  it("resets a field to unknown when its quote is not in the user's text", () => {
    const text = "HR wants to use ChatGPT to sort incoming job applications.";
    const read = make({ purposes: ["recruitment"], data_location: "eu", tool: { name: "ChatGPT", vendor: "OpenAI" } });
    const { answers, evidence } = validateExtraction(text, read, [
      { field: "purposes", quote: "sort incoming job applications", confidence: 0.9 },
      { field: "data_location", quote: "hosted in Frankfurt", confidence: 0.8 },
    ]);
    expect(answers.purposes).toEqual(["recruitment"]);
    expect(evidence.purposes?.quote).toBe("sort incoming job applications");
    expect(answers.data_location).toBe("unknown");
    expect(evidence.data_location).toBeUndefined();
    expect(answers.tool).toEqual({ name: "ChatGPT", vendor: null });
  });

  it("resets a field that has no quote at all", () => {
    const { answers } = validateExtraction("We use a tool.", make({ dpa_signed: "yes" }), []);
    expect(answers.dpa_signed).toBe("unknown");
  });
});
