import { z } from "zod";

import { SCHEMA_VERSION, answersSchema, type Answers, type Evidence } from "@/lib/assessment/schema";

// One check in progress, kept in this browser only. A new schema version starts fresh.
const KEY = `greenlight-check-${SCHEMA_VERSION}`;

const savedSchema = z.object({
  answers: answersSchema,
  evidence: z.record(
    z.string(),
    z.object({ quote: z.string(), confidence: z.number(), source: z.literal("vendor").optional() }),
  ),
  text: z.string(),
  vendorDoc: z.object({ name: z.string() }).nullable(),
  doneIds: z.array(z.string()).default([]),
  countrySelected: z.boolean().default(false),
  formMode: z.enum(["wizard", "review"]),
  /** Index of the furthest step the user has reached. */
  reached: z.number().int().min(0).max(4),
});
export type SavedCheck = Omit<z.infer<typeof savedSchema>, "evidence" | "answers"> & {
  answers: Answers;
  evidence: Evidence;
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
