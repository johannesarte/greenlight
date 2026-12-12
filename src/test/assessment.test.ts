import { describe, expect, it } from "vitest";

import { guessCountry } from "@/lib/assessment/country";
import { assess } from "@/lib/assessment/engine";
import { RULES } from "@/lib/assessment/rules";
import { QUESTIONS, optionValue } from "@/lib/assessment/questions";
import { FIELD_VALUES, emptyAnswers, type Answers } from "@/lib/assessment/schema";
import { EXTRACT_FIELDS, FEW_SHOT_INPUT, FEW_SHOT_OUTPUT, extractionJsonSchema, type RawExtraction } from "@/lib/assessment/extraction";
import { mergeReading, validateExtraction } from "@/lib/assessment/validate";

const TODAY = new Date("2026-12-12");
const ids = (a: ReturnType<typeof assess>) => a.fired.map((r) => r.id);
const make = (over: Partial<Answers>): Answers => ({ ...emptyAnswers(), ...over });

// Safe baseline: a company using a writing tool internally with no personal data.
const SAFE = make({
  country: "SE",
  org_type: "company",
  involvement: "use_as_is",
  purposes: ["writing_assist"],
  decision_about_people: "none",
  affected_groups: ["staff"],
  public_interaction: ["internal_only"],
  data_categories: ["no_personal"],
  vendor_staff_access: "no",
  retention: "up_to_30_days",
  vendor_jurisdiction: "eu",
  subprocessors: "none",
  scale: "small",
  human_override: "always",
});

describe("rule engine", () => {
  it("is green when nothing is risky and nothing is unknown", () => {
    const result = assess(SAFE, { today: TODAY });
    expect(result.light).toBe("green");
    expect(result.packs).toEqual(["base", "national_se"]);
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
      expect.arrayContaining([
        "AIA-HIGHRISK",
        "GDPR-DPA",
        "GDPR-TRANSFER",
        "GDPR-DPIA",
        "UNKNOWNS",
      ]),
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
      expect.arrayContaining([
        "AIA-FRIA",
        "GDPR-DPIA",
        "FRIA-DPIA-MERGE",
        "AIA-TRANSPARENCY",
        "SE-SECRECY",
      ]),
    );

    const withPolicy = assess(chatbot, { today: TODAY, policyIds: ["POL-NO-TRAINING"] });
    expect(withPolicy.light).toBe("red");
    expect(withPolicy.fired.find((r) => r.id === "POL-NO-TRAINING")?.then.fix).toMatch(/opt-out/);
  });

  it("a startup using ChatGPT for support gets no sector pack", () => {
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
    expect(result.packs).toEqual(["base", "national_se"]);
    expect(result.light).toBe("amber");
    expect(result.riskClass).toBe("minimal");
    expect(ids(result)).toEqual(expect.arrayContaining(["GDPR-DPA", "GDPR-TRANSFER"]));
    expect(ids(result)).not.toContain("GDPR-DPIA");
  });

  it("an unknown country keeps the answer amber", () => {
    const result = assess(make({ ...SAFE, country: "unknown" }), { today: TODAY });
    expect(result.light).toBe("amber");
    expect(result.unknownFields).toEqual(["country"]);
  });

  it("Swedish rules load only for Sweden; other EU countries get a not-covered note", () => {
    const authority = make({
      ...SAFE,
      org_type: "public_authority",
      data_categories: ["personal", "classified"],
      data_location: "eu",
      vendor_trains_on_data: "no",
      dpa_signed: "yes",
    });
    const se = assess(authority, { today: TODAY });
    expect(se.packs).toEqual(["base", "national_se", "public_sector"]);
    expect(ids(se)).toEqual(
      expect.arrayContaining(["SE-SUPERVISION", "SE-SECRECY", "SE-CLASSIFIED", "LOU-REQUIREMENTS"]),
    );
    expect(se.light).toBe("red");

    const de = assess({ ...authority, country: "DE" }, { today: TODAY });
    expect(de.packs).toEqual(["base", "public_sector"]);
    expect(ids(de)).toContain("NATIONAL-NOT-COVERED");
    expect(ids(de).filter((id) => id.startsWith("SE-") || id.startsWith("LOU-"))).toEqual([]);

    const outside = assess(make({ ...SAFE, country: "non_eu" }), { today: TODAY });
    expect(ids(outside)).toContain("NON-EU-SCOPE");
    expect(ids(outside)).not.toContain("NATIONAL-NOT-COVERED");
  });

  it("guesses the country from the browser language", () => {
    expect(guessCountry(["sv-SE", "en"])).toBe("SE");
    expect(guessCountry(["en-US", "sv"])).toBe("SE");
    expect(guessCountry(["de"])).toBe("DE");
    expect(guessCountry(["en-US"])).toBe("unknown");
  });

  it("ticking every amber step turns the light green, but stops and unknowns cannot be ticked away", () => {
    const startup = make({
      ...SAFE,
      data_categories: ["personal"],
      data_location: "non_eu",
      vendor_trains_on_data: "no",
      dpa_signed: "no",
    });
    const before = assess(startup, { today: TODAY });
    expect(before.light).toBe("amber");
    expect(before.openSteps).toBe(2);
    const one = assess(startup, { today: TODAY, doneIds: ["GDPR-DPA"] });
    expect(one.light).toBe("amber");
    expect(one.openSteps).toBe(1);
    expect(assess(startup, { today: TODAY, doneIds: ["GDPR-DPA", "GDPR-TRANSFER"] }).light).toBe(
      "green",
    );

    const red = make({ ...SAFE, purposes: ["social_scoring"] });
    expect(assess(red, { today: TODAY, doneIds: ["AIA-PROHIBITED"] }).light).toBe("red");
    expect(assess(emptyAnswers(), { today: TODAY, doneIds: ["UNKNOWNS"] }).light).toBe("amber");
  });

  it("prohibited purposes are red", () => {
    expect(assess(make({ ...SAFE, purposes: ["social_scoring"] }), { today: TODAY }).light).toBe(
      "red",
    );
    const emotion = assess(make({ ...SAFE, purposes: ["emotion_recognition"] }), { today: TODAY });
    expect(emotion.riskClass).toBe("prohibited"); // staff are affected: emotion recognition at work
  });

  it("automated decisions are red unless a person can always override", () => {
    const auto = make({ ...SAFE, decision_about_people: "automated", human_override: "sometimes" });
    expect(assess(auto, { today: TODAY }).light).toBe("red");
    expect(assess({ ...auto, human_override: "always" }, { today: TODAY }).light).toBe("amber");
  });

  it("sensitive data is red without a data processing agreement", () => {
    const health = make({
      ...SAFE,
      data_categories: ["special_category"],
      data_location: "eu",
      vendor_trains_on_data: "no",
    });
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
  const raw = (fields: RawExtraction["fields"], tool: RawExtraction["tool"] = { name: "", vendor: null }): RawExtraction => ({ tool, fields });

  it("resets a field to unknown when its quote is not in the user's text", () => {
    const text = "HR wants to use ChatGPT to sort incoming job applications.";
    const { answers, evidence } = validateExtraction(text, raw({
      purposes: { value: ["recruitment"], quote: "Sort incoming JOB applications", inferred: false },
      data_location: { value: "eu", quote: "hosted in Frankfurt", inferred: false },
      org_type: { value: "company", quote: "our company", inferred: true },
    }, { name: "ChatGPT", vendor: "OpenAI" }));
    expect(answers.purposes).toEqual(["recruitment"]);
    expect(evidence.purposes).toMatchObject({ quote: "Sort incoming JOB applications", confidence: 1 });
    expect(evidence.purposes?.inferred).toBeUndefined();
    expect(answers.data_location).toBe("unknown");
    expect(evidence.data_location).toBeUndefined();
    expect(answers.org_type).toBe("unknown");
    // The tool is named in the text; its well-known vendor is kept for the user to check.
    expect(answers.tool).toEqual({ name: "ChatGPT", vendor: "OpenAI" });
  });

  it("drops a tool that is not named in the text", () => {
    expect(validateExtraction("We use a tool.", raw({}, { name: "Copilot", vendor: "Microsoft" })).answers.tool).toEqual({ name: "", vendor: null });
  });

  it("resets a stated field that has no quote at all", () => {
    const { answers } = validateExtraction("We use a tool.", raw({ dpa_signed: { value: "yes", quote: "", inferred: false } }));
    expect(answers.dpa_signed).toBe("unknown");
  });

  it("keeps an inferred field without the exact keyword and marks it for confirmation", () => {
    const { answers, evidence } = validateExtraction("A helper on the town website.", raw({
      affected_groups: { value: ["citizens"], quote: "", inferred: true },
      org_type: { value: "public_authority", quote: "the town website", inferred: true },
    }));
    expect(answers.affected_groups).toEqual(["citizens"]);
    expect(evidence.affected_groups).toMatchObject({ quote: "", inferred: true });
    expect(answers.org_type).toBe("public_authority");
    expect(evidence.org_type).toMatchObject({ quote: "the town website", inferred: true });
  });

  it("never keeps a vendor fact that was inferred without a quote", () => {
    const { answers } = validateExtraction("We use a Swedish tool.", raw({
      data_location: { value: "eu", quote: "", inferred: true },
      vendor_trains_on_data: { value: "no", quote: "", inferred: true },
      data_categories: { value: ["no_personal"], quote: "", inferred: true },
    }));
    expect([answers.data_location, answers.vendor_trains_on_data, answers.data_categories]).toEqual(["unknown", "unknown", []]);
  });

  it("accepts an option's label, maps it to the form's value, and drops anything else", () => {
    const text = "Customer chat for hiring, run with care.";
    const { answers } = validateExtraction(text, raw({
      purposes: { value: ["Customer chat or support", "hiring", "robots"], quote: "customer chat", inferred: false },
      decision_about_people: { value: "maybe", quote: "with care", inferred: false },
    }));
    expect(answers.purposes).toEqual(["customer_chat", "recruitment"]);
    expect(answers.decision_about_people).toBe("unknown");
    expect(optionValue("data_location", "In the EU")).toBe("eu");
    expect(optionValue("data_location", "Mars")).toBeUndefined();
  });

  it("the form's options and the AI schema use the same values", () => {
    for (const q of QUESTIONS) expect(q.options.map((o) => o.value).sort()).toEqual([...FIELD_VALUES[q.field]].sort());
    const schema = extractionJsonSchema().properties.fields;
    expect(schema.required).toEqual(EXTRACT_FIELDS);
    expect(schema.properties["purposes"]?.properties.value).toEqual({ type: "array", items: { type: "string", enum: [...FIELD_VALUES.purposes] } });
    expect(schema.properties["org_type"]?.properties.value).toEqual({ type: "string", enum: [...FIELD_VALUES.org_type] });
  });

  it("the example in the prompt passes the check as written", () => {
    const { answers, evidence } = validateExtraction(FEW_SHOT_INPUT, FEW_SHOT_OUTPUT);
    expect(answers).toMatchObject({
      org_type: "public_authority", tool: { name: "ChatGPT", vendor: "OpenAI" }, purposes: ["customer_chat"],
      public_interaction: ["chatbot_public"], affected_groups: ["citizens"], decision_about_people: "none",
      data_categories: [], data_location: "unknown", dpa_signed: "unknown",
    });
    expect(Object.entries(evidence).filter(([, e]) => e.inferred).map(([f]) => f).sort())
      .toEqual(["affected_groups", "decision_about_people", "org_type", "public_interaction"]);
  });

  it("a new reading fills empty fields and replaces an earlier reading, never the user's or the vendor's answers", () => {
    const current = {
      answers: make({ org_type: "company", purposes: ["writing_assist"], data_location: "eu", tool: { name: "My tool", vendor: null } }),
      evidence: { purposes: { quote: "write texts", confidence: 1 }, data_location: { quote: "hosted in the EU", confidence: 1, source: "catalog" as const } },
    };
    const merged = mergeReading(current, validateExtraction(FEW_SHOT_INPUT, FEW_SHOT_OUTPUT));
    expect(merged.answers).toMatchObject({ org_type: "company", purposes: ["customer_chat"], data_location: "eu", affected_groups: ["citizens"], tool: { name: "My tool", vendor: null } });
    expect(merged.evidence.purposes?.quote).toBe("chatbot for our website");
    expect(merged.evidence.org_type).toBeUndefined();
  });
});

describe("vendor data handling", () => {
  // A company putting personal data into a tool whose vendor facts are all known and fine.
  const PERSONAL = make({
    ...SAFE,
    data_categories: ["personal"],
    data_location: "eu",
    vendor_trains_on_data: "no",
    dpa_signed: "yes",
  });
  const guide = (a: Answers) =>
    Object.fromEntries(assess(a, { today: TODAY }).dataGuide.map((row) => [row.id, row.light]));

  it("unknown vendor facts keep the answer amber only when personal data goes in", () => {
    const blank = {
      vendor_staff_access: "unknown",
      retention: "unknown",
      vendor_jurisdiction: "unknown",
      subprocessors: "unknown",
    } as const;
    expect(assess(PERSONAL, { today: TODAY }).light).toBe("green");
    const unknown = assess({ ...PERSONAL, ...blank }, { today: TODAY });
    expect(unknown.light).toBe("amber");
    expect(unknown.unknownFields).toEqual([
      "vendor_staff_access",
      "retention",
      "vendor_jurisdiction",
      "subprocessors",
    ]);
    expect(assess({ ...SAFE, ...blank }, { today: TODAY }).light).toBe("green");
  });

  it("keeping personal data longer than a year needs an agreed deletion period", () => {
    const result = assess({ ...PERSONAL, retention: "longer" }, { today: TODAY });
    expect(result.light).toBe("amber");
    expect(ids(result)).toContain("GDPR-RETENTION");
    expect(ids(assess({ ...PERSONAL, retention: "up_to_1_year" }, { today: TODAY }))).not.toContain(
      "GDPR-RETENTION",
    );
  });

  it("subcontractors outside the EU count as a transfer even when storage is in the EU", () => {
    const outside = assess({ ...PERSONAL, subprocessors: "outside_eu" }, { today: TODAY });
    expect(outside.light).toBe("amber");
    expect(ids(outside)).toEqual(
      expect.arrayContaining(["GDPR-SUBPROCESSORS", "GDPR-SUBPROCESSOR-TRANSFER"]),
    );
    const inside = assess({ ...PERSONAL, subprocessors: "eu_only" }, { today: TODAY });
    expect(inside.light).toBe("green");
    expect(ids(inside)).toContain("GDPR-SUBPROCESSORS");
    expect(ids(inside)).not.toContain("GDPR-SUBPROCESSOR-TRANSFER");
  });

  it("every AI Act rule links to its article on EUR-Lex and in the AI Act Explorer", () => {
    const aiAct = RULES.filter((r) => r.law === "EU AI Act");
    expect(aiAct.length).toBeGreaterThan(5);
    for (const rule of aiAct) {
      const n = rule.article.match(/Art\. (\d+)/)?.[1];
      expect(rule.source_url, rule.id).toMatch(
        new RegExp(`^https://eur-lex\\.europa\\.eu/.*#art_${n}$`),
      );
      expect(rule.explainer_url, rule.id).toBe(
        `https://artificialintelligenceact.eu/article/${n}/`,
      );
    }
  });

  it("voluntary frameworks only add recommendations and never change the light", () => {
    const voluntary = RULES.filter((r) => /voluntary|Product Liability/.test(r.law));
    expect(voluntary.map((r) => r.id).sort()).toEqual(
      ["REC-GPAI-CODE", "REC-INCIDENT-PLAN", "REC-LIABILITY", "REC-MONITORING", "REC-PILOT"].sort(),
    );
    for (const rule of voluntary) {
      expect(rule.layer, rule.id).toBe("advice");
      expect(rule.then.light, rule.id).toBe("green");
      expect(rule.source_url, rule.id).toBeTruthy();
    }
  });

  it("a larger roll-out gets the pilot, monitoring and incident-plan recommendations", () => {
    const small = ids(assess(SAFE, { today: TODAY }));
    expect(small).not.toContain("REC-MONITORING");
    expect(small).not.toContain("REC-INCIDENT-PLAN");
    const large = assess({ ...PERSONAL, scale: "large" }, { today: TODAY });
    expect(ids(large)).toEqual(
      expect.arrayContaining(["REC-PILOT", "REC-MONITORING", "REC-INCIDENT-PLAN"]),
    );
  });

  it("buying a tool adds the liability contract tip; building your own does not", () => {
    expect(ids(assess(SAFE, { today: TODAY }))).toContain("REC-LIABILITY");
    expect(ids(assess({ ...SAFE, involvement: "build" }, { today: TODAY }))).not.toContain(
      "REC-LIABILITY",
    );
  });

  it("a signed GPAI code is a good sign, and not knowing it is never a missing step", () => {
    const unknown = assess({ ...PERSONAL, gpai_code_signed: "unknown" }, { today: TODAY });
    expect(unknown.light).toBe("green");
    expect(ids(unknown)).not.toContain("REC-GPAI-CODE");
    const signed = assess({ ...PERSONAL, gpai_code_signed: "yes" }, { today: TODAY });
    expect(signed.light).toBe("green");
    expect(ids(signed)).toContain("REC-GPAI-CODE");
  });

  it("vendor staff reading the content adds a recommendation, not a stop", () => {
    const result = assess({ ...PERSONAL, vendor_staff_access: "yes" }, { today: TODAY });
    expect(result.light).toBe("green");
    expect(result.fired.find((r) => r.id === "REC-STAFF-ACCESS")?.layer).toBe("advice");
  });

  it("a vendor under US law is flagged for Swedish public bodies only", () => {
    const us = { ...PERSONAL, vendor_jurisdiction: "us" } as const;
    const authority = assess({ ...us, org_type: "public_authority" }, { today: TODAY });
    expect(ids(authority)).toContain("SE-US-JURISDICTION");
    expect(authority.light).toBe("amber");
    expect(ids(assess(us, { today: TODAY }))).not.toContain("SE-US-JURISDICTION");
    expect(
      ids(assess({ ...us, org_type: "public_authority", country: "DE" }, { today: TODAY })),
    ).not.toContain("SE-US-JURISDICTION");
  });

  it("data guide: internal text is a go only when the vendor does not train on it", () => {
    expect(guide({ ...SAFE, vendor_trains_on_data: "no" })["internal"]).toBe("green");
    expect(guide({ ...SAFE, vendor_trains_on_data: "opt_out" })["internal"]).toBe("amber");
    expect(guide({ ...SAFE, vendor_trains_on_data: "yes" })["internal"]).toBe("red");
    expect(guide({ ...SAFE, vendor_trains_on_data: "unknown" })["internal"]).toBe("amber");
  });

  it("data guide: personal data needs a signed agreement and EU storage", () => {
    expect(guide(PERSONAL)["personal"]).toBe("green");
    expect(guide({ ...PERSONAL, data_location: "non_eu" })["personal"]).toBe("amber");
    expect(guide({ ...PERSONAL, dpa_signed: "unknown" })["personal"]).toBe("amber");
    expect(guide({ ...PERSONAL, dpa_signed: "no" })["personal"]).toBe("red");
  });

  it("data guide: public information is always a go; sensitive and secret data always a stop", () => {
    for (const answers of [SAFE, PERSONAL, emptyAnswers()]) {
      const g = guide(answers);
      expect([g["public"], g["sensitive"], g["secret"]]).toEqual(["green", "red", "red"]);
    }
  });

  it("a fact read from the vendor's text is kept and marked as coming from the vendor", () => {
    const text = "We want a chatbot for our website.";
    const vendor = "Conversations are deleted after 30 days.";
    const { answers, evidence } = validateExtraction(text, {
      tool: { name: "", vendor: null },
      fields: {
        retention: { value: "up_to_30_days", quote: "deleted after 30 days", inferred: false },
        data_location: { value: "eu", quote: "stored in Ireland", inferred: false },
      },
    }, vendor);
    expect(answers.retention).toBe("up_to_30_days");
    expect(evidence.retention?.source).toBe("vendor");
    expect(answers.data_location).toBe("unknown");
  });
});
