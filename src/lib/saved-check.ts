import { z } from "zod";

import type { NotCheckable, PolicyDraft } from "@/lib/assessment/policy";
import type { VendorCheck } from "@/lib/assessment/vendors";
import { SCHEMA_VERSION, answersSchema, type Answers, type Evidence } from "@/lib/assessment/schema";

// One check in progress, kept in this browser only. A new schema version starts fresh.
const KEY = `greenlight-check-${SCHEMA_VERSION}`;

const savedSchema = z.object({
  answers: answersSchema,
  evidence: z.record(
    z.string(),
    z.object({ quote: z.string(), confidence: z.number(), source: z.enum(["vendor", "catalog", "web"]).optional(), url: z.string().optional(), inferred: z.boolean().optional() }),
  ),
  text: z.string(),
  /** The description the AI last read, so the same text is not read twice over the user's edits. */
  readFor: z.string().default(""),
  /** The organisation's own policy: its file name, the drafted rules and which ones are approved. */
  policy: z.object({
    name: z.string().nullable(), example: z.boolean(),
    drafts: z.array(z.object({
      id: z.string(), title: z.string(), obligation: z.string(), quote: z.string(), light: z.enum(["amber", "red"]),
      owner: z.enum(["Legal", "IT", "HR", "Management", "Vendor"]),
      conditions: z.array(z.object({ field: z.string(), values: z.array(z.string()) })),
      approved: z.boolean(), approvedOn: z.string().optional(),
    })),
    notCheckable: z.array(z.object({ quote: z.string(), reason: z.string() })),
  }),
  vendor: z.object({
    status: z.enum(["none", "catalog", "looking", "found", "unsafe", "unknown"]), key: z.string(),
    toolId: z.string().optional(), documents: z.array(z.object({ title: z.string(), url: z.string() })),
  }),
  doneIds: z.array(z.string()).default([]),
  countrySelected: z.boolean().default(false),
  formMode: z.enum(["wizard", "review"]),
  /** Index of the furthest step the user has reached. */
  reached: z.number().int().min(0).max(4),
});
export interface PolicyState { name: string | null; example: boolean; drafts: PolicyDraft[]; notCheckable: NotCheckable[] }
export const NO_POLICY: PolicyState = { name: null, example: false, drafts: [], notCheckable: [] };
export type SavedCheck = Omit<z.infer<typeof savedSchema>, "evidence" | "answers" | "policy" | "vendor"> & {
  answers: Answers;
  evidence: Evidence;
  policy: PolicyState;
  vendor: VendorCheck;
};

/** Browser only. Returns null when nothing usable is stored. */
export function loadCheck(): SavedCheck | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = savedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as SavedCheck) : null;
  } catch {
    return null;
  }
}

export function saveCheck(check: SavedCheck): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(check));
  } catch {
    // Storage can be full or switched off; the check still works without it.
  }
}
