import { describe, expect, it } from "vitest";

import { assess } from "@/lib/assessment/engine";
import { checkDrafts, policyRulesFrom, type RawDraft } from "@/lib/assessment/policy";
import { emptyAnswers, type Answers } from "@/lib/assessment/schema";
import { applyVendorFacts, catalogFacts, checkLookup, findCatalogTool } from "@/lib/assessment/vendors";
import { TOOL_CATALOG } from "@/rules/vendors";

const safe: Answers = { ...emptyAnswers(), country: "SE", org_type: "company", involvement: "use_as_is",
  purposes: ["writing_assist"], decision_about_people: "none", affected_groups: ["staff"],
  public_interaction: ["internal_only"], data_categories: ["no_personal"], data_location: "eu",
  vendor_trains_on_data: "no", dpa_signed: "yes", human_override: "always", vendor_terms: "published" };

const POLICY = "Riktlinjer för AI. Känsliga personuppgifter får aldrig läggas in i AI-verktyg. Nya AI-verktyg ska godkännas av IT-chefen. Vi använder AI ansvarsfullt.";
const draft = (over: Partial<RawDraft>): RawDraft => ({
  title: "No sensitive data", obligation: "Keep sensitive personal data out of AI tools.",
  quote: "Känsliga personuppgifter får aldrig läggas in i AI-verktyg.", light: "red", owner: "Management",
  conditions: [{ field: "data_categories", values: ["special_category"] }], ...over,
});

describe("rules drafted from an uploaded policy", () => {
  it("keeps a draft whose quote is in the policy, unapproved", () => {
    const { drafts } = checkDrafts(POLICY, [draft({})], []);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]).toMatchObject({ approved: false, light: "red" });
  });
  it("drops a draft whose quote is not in the policy", () => {
    expect(checkDrafts(POLICY, [draft({ quote: "All AI use is forbidden on Fridays." })], [])).toEqual({ drafts: [], notCheckable: [] });
  });
  it("lists a draft with an unknown fact or value as not checkable", () => {
    const { drafts, notCheckable } = checkDrafts(POLICY, [draft({ conditions: [{ field: "budget", values: ["high"] }] }), draft({ conditions: [{ field: "data_categories", values: ["secret_sauce"] }] }), draft({ light: "green" })], []);
    expect(drafts).toEqual([]);
    expect(notCheckable).toHaveLength(3);
  });
  it("keeps vague sentences only when they are really in the policy", () => {
    const { notCheckable } = checkDrafts(POLICY, [], [{ quote: "Vi använder AI ansvarsfullt.", reason: "Too vague." }, { quote: "Invented sentence here.", reason: "x" }]);
    expect(notCheckable).toEqual([{ quote: "Vi använder AI ansvarsfullt.", reason: "Too vague." }]);
  });
  it("only approved drafts become rules, and they change the light", () => {
    const { drafts } = checkDrafts(POLICY, [draft({}), draft({ title: "IT approval", obligation: "Get the IT manager's approval.", quote: "Nya AI-verktyg ska godkännas av IT-chefen.", light: "amber", owner: "IT", conditions: [] })], []);
    expect(policyRulesFrom(drafts, "policy.pdf")).toEqual([]);
    const approved = drafts.map((d) => ({ ...d, approved: true, approvedOn: "2026-12-12" }));
    const policyRules = policyRulesFrom(approved, "policy.pdf");
    expect(assess(safe, { coreOnly: true }).light).toBe("green");
    const amber = assess(safe, { coreOnly: true, policyRules });
    expect(amber.light).toBe("amber");
    expect(amber.fired.find((r) => r.id === "POL-OWN-2")).toMatchObject({ layer: "policy", quote: "Nya AI-verktyg ska godkännas av IT-chefen." });
    expect(assess({ ...safe, data_categories: ["special_category"] }, { coreOnly: true, policyRules }).fired.find((r) => r.id === "POL-OWN-1")?.then.light).toBe("red");
    expect(assess(safe, { coreOnly: true, policyRules, doneIds: ["POL-OWN-2"] }).light).toBe("green");
  });
  it("an own-policy rule can never loosen the answer or pose as law", () => {
    const [rule] = policyRulesFrom([{ ...checkDrafts(POLICY, [draft({ conditions: [] })], []).drafts[0]!, approved: true }], "p");
    const green = { ...rule!, layer: "law" as const, pack: "base" as const, then: { light: "green" as const, obligation: "Anything goes." } };
    expect(assess(safe, { coreOnly: true, policyRules: [green] }).fired.some((r) => r.id === green.id)).toBe(false);
    const red = assess(safe, { coreOnly: true, policyRules: [{ ...rule!, layer: "law", pack: "base" }] }).fired.find((r) => r.id === rule!.id);
    expect(red).toMatchObject({ layer: "policy", pack: "policy" });
  });
});

describe("known tools and vendor lookup", () => {
  it("finds a known tool by exact name or alias only", () => {
    expect(findCatalogTool("  microsoft copilot ")?.id).toBe("microsoft-copilot");
    expect(findCatalogTool("ChatGPT")?.id).toBe("chatgpt-personal");
    expect(findCatalogTool("Claude")?.id).toBe("claude-personal");
    expect(findCatalogTool("Claude Enterprise")?.facts).toMatchObject({ vendor_trains_on_data: { value: "no" }, data_location: { value: "non_eu" } });
    expect(findCatalogTool("ChatGPT-like helper")).toBeUndefined();
    expect(findCatalogTool("")).toBeUndefined();
  });
  it("every catalog fact has a quote and an https source", () => {
    for (const tool of TOOL_CATALOG) for (const fact of catalogFacts(tool)) {
      expect(fact.quote.length).toBeGreaterThan(10);
      expect(fact.url.startsWith("https://")).toBe(true);
    }
  });
  it("catalog facts fill unknown fields with their source, but never replace the user's answer", () => {
    const tool = findCatalogTool("Microsoft Copilot")!;
    const blank = { ...safe, data_location: "unknown" as const, vendor_trains_on_data: "yes" as const, vendor_terms: "unknown" as const };
    const { answers, evidence } = applyVendorFacts(blank, {}, catalogFacts(tool), "catalog", "published");
    expect(answers).toMatchObject({ data_location: "eu", vendor_trains_on_data: "yes", vendor_terms: "published" });
    expect(evidence.data_location).toMatchObject({ source: "catalog" });
    expect(evidence.vendor_trains_on_data).toBeUndefined();
    // Switching to another tool clears facts that came from the first one.
    const next = applyVendorFacts(answers, evidence, [], "web", "unknown");
    expect(next.answers.data_location).toBe("unknown");
    expect(next.evidence.data_location).toBeUndefined();
  });
  it("a looked-up fact survives only if its quote is on a page that loaded", () => {
    const url = "https://vendor.example/privacy";
    const pages = new Map([[url, "We care. Customer data is stored in the European Union only. Bye."]]);
    const claimed = {
      documents: [{ title: "Privacy", url }, { title: "Gone", url: "https://vendor.example/missing" }],
      facts: [
        { field: "data_location" as const, value: "eu", quote: "Customer data is stored in the European Union only.", url },
        { field: "vendor_trains_on_data" as const, value: "no", quote: "We never train on customer data.", url },
        { field: "data_location" as const, value: "mars", quote: "Customer data is stored in the European Union only.", url },
      ],
    };
    const checked = checkLookup(claimed, pages);
    expect(checked.documents).toEqual([{ title: "Privacy", url }]);
    expect(checked.facts).toHaveLength(1);
    expect(checked.facts[0]?.field).toBe("data_location");
  });
  it("a vendor with no published terms is always red, whatever data goes in", () => {
    const none = assess({ ...safe, vendor_terms: "not_found" }, { coreOnly: true });
    expect(none.light).toBe("red");
    expect(none.fired.find((r) => r.id === "REC-NO-TERMS")?.layer).toBe("advice");
    const personal = assess({ ...safe, vendor_terms: "not_found", data_categories: ["personal"] }, { coreOnly: true });
    expect(personal.fired.find((r) => r.id === "GDPR-NO-TERMS")).toMatchObject({ layer: "law", article: "Art. 28(1)" });
    expect(personal.fired.some((r) => r.id === "REC-NO-TERMS")).toBe(false);
    expect(assess({ ...safe, vendor_terms: "not_found" }, { coreOnly: true, doneIds: ["REC-NO-TERMS"] }).light).toBe("red");
  });
  it("an unchecked vendor is not flagged unsafe and adds no question of its own", () => {
    const unknown = assess({ ...safe, vendor_terms: "unknown" }, { coreOnly: true });
    expect(unknown.light).toBe("green");
    expect(unknown.unknownFields).not.toContain("vendor_terms");
  });
});
