import { z } from "zod";

import { canTick, type Assessment } from "./engine";
import { ASK_QUESTION, labelFor } from "./questions";
import type { Answers } from "./schema";
import { findCatalogTool, normalise } from "./vendors";

// The usage guideline is a fixed template filled from the confirmed facts, the fired rules and the
// data guide. Nothing here is generated: AI may only smooth the wording of lines that are not rules.

export const SECTIONS = [
  { id: "approved_for", title: "Approved for", empty: "No purpose was given." },
  { id: "may_put_in", title: "You may put in", empty: "Nothing yet." },
  { id: "never_put_in", title: "Never put in", empty: "Nothing listed." },
  { id: "settings", title: "Required settings", empty: "No special settings." },
  { id: "before_start", title: "Before you start", empty: "Nothing more to do." },
  { id: "questions", title: "Questions", empty: "No contact given." },
] as const;
export type SectionId = (typeof SECTIONS)[number]["id"];

const lineSchema = z.object({
  id: z.string(),
  text: z.string(),
  /** Law and article, shown beside the line and never rewritten. */
  ref: z.string().optional(),
  /** Comes from a rule or a data-guide decision: AI never rewords it. */
  fixed: z.boolean().optional(),
  /** Changed by a person: AI never overwrites it. */
  edited: z.boolean().optional(),
});
const lines = z.array(lineSchema);
export const guidelineSchema = z.object({
  id: z.string(),
  tool: z.string(),
  title: z.string(),
  purpose: z.string(),
  sections: z.object({ approved_for: lines, may_put_in: lines, never_put_in: lines, settings: lines, before_start: lines, questions: lines }),
  basedOn: z.array(z.object({ id: z.string(), title: z.string(), law: z.string(), article: z.string(), url: z.string().optional() })),
  decidedOn: z.string(),
  reviewBy: z.string(),
  approval: z.object({ by: z.string(), on: z.string() }).optional(),
});
export type Guideline = z.infer<typeof guidelineSchema>;
export type GuidelineLine = z.infer<typeof lineSchema>;

const PERSONAL = ["personal", "special_category", "biometric", "criminal"];
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Offered for a green result, or an amber one where every checklist step is ticked. Never for red. */
export function canCreateGuideline(result: Assessment): boolean {
  if (result.light === "green") return true;
  return result.light === "amber" && result.fired.filter(canTick).every((rule) => rule.done);
}

/** One tool, one guideline: the same tool name always gives the same id. */
export const guidelineId = (toolName: string) => normalise(toolName) || "ai-tool";

/** `today` is YYYY-MM-DD; the review date is twelve months later. */
export function buildGuideline(answers: Answers, result: Assessment, today: string): Guideline {
  const tool = answers.tool.name.trim() || "this AI tool";
  const [y = 2026, m = 1, d = 1] = today.split("-").map(Number);
  const reviewBy = new Date(Date.UTC(y + 1, m - 1, d)).toISOString().slice(0, 10);
  const purposes = answers.purposes.map((p) => labelFor("purposes", p));
  const known = findCatalogTool(answers.tool.name);
  const rules = result.fired.filter((rule) => rule.id !== "UNKNOWNS");

  const guideLine = (row: Assessment["dataGuide"][number]): GuidelineLine =>
    row.light === "green"
      ? { id: `data-${row.id}`, text: `${row.label}, such as ${lowerFirst(row.examples)}.` }
      : { id: `data-${row.id}`, text: `${row.label} (${lowerFirst(row.examples)}). ${row.text}`, fixed: true };

  const settings: GuidelineLine[] = [];
  if (known) settings.push({ id: "set-plan", text: `Use ${known.name}. This guideline does not cover other versions of the tool.` });
  if (answers.vendor_trains_on_data === "no") settings.push({ id: "set-training", text: "Stay on a plan where the vendor does not train on our data." });
  if (answers.vendor_trains_on_data === "opt_out") settings.push({ id: "set-training", text: "Turn off training on our data in the tool's settings before first use." });
  if (answers.data_location === "eu") settings.push({ id: "set-location", text: "Keep data storage in the EU. Do not switch region." });
  settings.push({ id: "set-history", text: "Keep chat history off where you can." });

  const contacts: GuidelineLine[] = [];
  if (answers.data_categories.some((c) => PERSONAL.includes(c))) contacts.push({ id: "ask-dpo", text: "Data protection officer: anything about personal data." });
  contacts.push({ id: "ask-it", text: "IT: accounts, settings and access." });
  if (rules.some((rule) => rule.then.owner === "Legal")) contacts.push({ id: "ask-legal", text: "Legal: the agreement with the vendor." });

  return {
    id: guidelineId(answers.tool.name),
    tool,
    title: `How we use ${tool} at our organisation`,
    purpose: purposes.join(", ") || "Not specified",
    sections: {
      approved_for: purposes.map((text, i) => ({ id: `purpose-${i}`, text: `${text}.` })),
      may_put_in: result.dataGuide.filter((row) => row.light !== "red").map(guideLine),
      never_put_in: [
        ...result.dataGuide.filter((row) => row.light === "red").map(guideLine),
        { id: "never-secrets", text: "Passwords, access keys and other login details." },
      ],
      settings,
      before_start: [
        // Duties from the law and the organisation's own policy, word for word from the rule.
        ...rules.filter((rule) => rule.layer !== "advice").map((rule) => ({
          id: `rule-${rule.id}`, text: rule.then.obligation, ref: `${rule.law}, ${rule.article}`, fixed: true,
        })),
        ...result.unknownFields.map((field) => ({ id: `open-${field}`, text: `Still open, get an answer first: ${ASK_QUESTION[field]}`, fixed: true })),
      ],
      questions: contacts,
    },
    basedOn: rules.map((rule) => ({
      id: rule.id, title: rule.title, law: rule.law, article: rule.article,
      ...(rule.source_url ? { url: rule.source_url } : {}),
    })),
    decidedOn: today,
    reviewBy,
  };
}

/** The lines AI may smooth: not a rule, not a data-guide decision, not changed by a person. */
export function rewritableLines(guideline: Guideline): { id: string; text: string }[] {
  return SECTIONS.flatMap(({ id }) => guideline.sections[id])
    .filter((line) => !line.fixed && !line.edited)
    .map(({ id, text }) => ({ id, text }));
}

const LEGAL_WORDS = /\b(art\.?|article|gdpr|ai act|regulation|directive|law|legal|lawful|must|shall|required|prohibited|allowed|permitted)\b/gi;
const anchorsOf = (text: string) => [
  ...(text.match(/\d+/g) ?? []),
  // Names and abbreviations: capitalised words that do not open the line.
  ...(text.slice(1).match(/\b[A-Z][A-Za-z0-9]*\b/g) ?? []),
].map((s) => s.toLowerCase());

/**
 * Keeps a reworded line only when it is a rewording: same line, every name and number still there,
 * no new numbers or legal wording, and not much longer. Anything else keeps the template's text.
 */
export function checkRewrite(original: readonly { id: string; text: string }[], rewritten: readonly { id: string; text: string }[]): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const { id, text } of rewritten) {
    const before = original.find((line) => line.id === id)?.text;
    const after = text.replace(/\s+/g, " ").trim();
    if (before === undefined || !after || id in kept) continue;
    if (after.length > Math.max(before.length * 1.6, before.length + 40)) continue;
    const lower = after.toLowerCase();
    if (!anchorsOf(before).every((anchor) => lower.includes(anchor))) continue;
    if ((after.match(/\d+/g) ?? []).some((n) => !before.includes(n))) continue;
    const beforeLower = before.toLowerCase();
    if ((lower.match(LEGAL_WORDS) ?? []).some((word) => !beforeLower.includes(word))) continue;
    kept[id] = after;
  }
  return kept;
}

/** Changes that cannot be undone by a reload: what the draft was built from. */
export function guidelineBasis(answers: Answers, result: Assessment): string {
  return JSON.stringify([answers, result.fired.map((rule) => `${rule.id}:${rule.done}`), result.unknownFields]);
}
