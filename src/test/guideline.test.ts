import { describe, expect, it } from "vitest";

import { decodeGuideline, encodeGuideline } from "@/lib/approved-tools";
import { DEMOS, MUNICIPAL_POLICY_IDS } from "@/lib/assessment/demos";
import { assess, canTick } from "@/lib/assessment/engine";
import { buildGuideline, canCreateGuideline, checkRewrite, rewritableLines } from "@/lib/assessment/guideline";

const demo = (id: string) => DEMOS.find((d) => d.id === id)!.answers;
const run = (id: string, doneIds: string[] = [], policyIds: string[] = []) => assess(demo(id), { coreOnly: true, doneIds, policyIds });

describe("Create usage guideline: when it is offered", () => {
  it("is offered for a green result", () => {
    const result = run("writing");
    expect(result.light).toBe("green");
    expect(canCreateGuideline(result)).toBe(true);
  });
  it("is hidden for a red result", () => {
    const result = run("chatbot", [], MUNICIPAL_POLICY_IDS);
    expect(result.light).toBe("red");
    expect(canCreateGuideline(result)).toBe(false);
  });
  it("is hidden for amber until every checklist item is ticked", () => {
    const open = run("hr");
    expect(open.light).toBe("amber");
    expect(canCreateGuideline(open)).toBe(false);
    const steps = open.fired.filter(canTick).map((r) => r.id);
    expect(canCreateGuideline(run("hr", steps.slice(1)))).toBe(false);
    expect(canCreateGuideline(run("hr", steps))).toBe(true);
  });
  it("is offered for amber with every item ticked and a question still open", () => {
    const answers = { ...demo("hr"), data_location: "unknown" as const };
    const steps = assess(answers, { coreOnly: true }).fired.filter(canTick).map((r) => r.id);
    const result = assess(answers, { coreOnly: true, doneIds: steps });
    expect(result.light).toBe("amber");
    expect(canCreateGuideline(result)).toBe(true);
    const open = buildGuideline(answers, result, "2026-12-12").sections.before_start.map((l) => l.text);
    expect(open.some((text) => text.includes("Where is our data stored"))).toBe(true);
  });
});

describe("Usage guideline template", () => {
  const answers = demo("hr");
  const steps = assess(answers, { coreOnly: true }).fired.filter(canTick).map((r) => r.id);
  const result = assess(answers, { coreOnly: true, doneIds: steps });
  const guideline = buildGuideline(answers, result, "2026-12-12");

  it("names the tool and reviews after twelve months", () => {
    expect(guideline.title).toBe("How we use Recruitment assistant at our organisation");
    expect(guideline.decidedOn).toBe("2026-12-12");
    expect(guideline.reviewBy).toBe("2027-12-12");
    expect(guideline.approval).toBeUndefined();
  });
  it("lists every fired rule with its law and article under Based on", () => {
    const rules = result.fired.filter((r) => r.id !== "UNKNOWNS");
    expect(guideline.basedOn.map((r) => r.id)).toEqual(rules.map((r) => r.id));
    for (const rule of rules) expect(guideline.basedOn).toContainEqual(expect.objectContaining({ id: rule.id, law: rule.law, article: rule.article }));
  });
  it("keeps each legal duty word for word, with its reference", () => {
    const dpa = result.fired.find((r) => r.id === "GDPR-DPA")!;
    expect(guideline.sections.before_start).toContainEqual({ id: "rule-GDPR-DPA", text: dpa.then.obligation, ref: `${dpa.law}, ${dpa.article}`, fixed: true });
  });
  it("splits the data guide into may and never", () => {
    const red = result.dataGuide.filter((row) => row.light === "red").map((row) => `data-${row.id}`);
    expect(guideline.sections.never_put_in.map((l) => l.id)).toEqual([...red, "never-secrets"]);
    expect(guideline.sections.may_put_in.map((l) => l.id)).toContain("data-public");
    expect(guideline.sections.may_put_in.some((l) => red.includes(l.id))).toBe(false);
  });
  it("never hands rules or a person's edits to the AI for rewording", () => {
    const edited = { ...guideline, sections: { ...guideline.sections, settings: guideline.sections.settings.map((l) => ({ ...l, edited: true })) } };
    const ids = rewritableLines(edited).map((l) => l.id);
    expect(ids.some((id) => id.startsWith("rule-") || id.startsWith("set-"))).toBe(false);
    expect(ids).toContain("data-public");
  });
  it("survives a shared link", () => {
    const approved = { ...guideline, approval: { by: "Anna Berg, IT manager", on: "2026-12-12" } };
    expect(decodeGuideline(encodeGuideline(approved))).toEqual(approved);
    expect(decodeGuideline("not-a-guideline")).toBeNull();
  });
});

describe("AI rewording check", () => {
  const original = [
    { id: "a", text: "Use ChatGPT Enterprise / Business. This guideline does not cover other versions of the tool." },
    { id: "b", text: "Keep chat history off where you can." },
  ];
  it("keeps a plain rewording", () => {
    expect(checkRewrite(original, [{ id: "b", text: "Turn chat history off whenever you can." }])).toEqual({ b: "Turn chat history off whenever you can." });
  });
  it("drops a line that loses a name", () => {
    expect(checkRewrite(original, [{ id: "a", text: "Use the business plan only. Other versions are not covered." }])).toEqual({});
  });
  it("drops a line that adds a legal reference, a number or a new line", () => {
    expect(checkRewrite(original, [
      { id: "b", text: "Keep chat history off, as GDPR requires." },
      { id: "b", text: "Keep chat history off for 30 days." },
      { id: "c", text: "Never share your account." },
    ])).toEqual({});
  });
});

describe("Follow-up questions after the description", () => {
  it("asks only the organisation's own open facts, one per field", async () => {
    const { followUpFields } = await import("@/lib/assessment/questions");
    const { emptyAnswers } = await import("@/lib/assessment/schema");
    expect(followUpFields(emptyAnswers())).toEqual(["purposes", "affected_groups", "public_interaction", "decision_about_people", "human_override", "data_categories", "scale", "dpa_signed"]);
    const partly = { ...emptyAnswers(), purposes: ["customer_chat" as const], scale: "medium" as const, data_location: "unknown" as const };
    expect(followUpFields(partly)).not.toContain("purposes");
    expect(followUpFields(partly)).not.toContain("scale");
    expect(followUpFields(partly)).not.toContain("data_location");
    expect(followUpFields(partly, ["dpa_signed"])).not.toContain("dpa_signed");
  });
});
