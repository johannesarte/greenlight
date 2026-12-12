import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import { z } from "zod";

import { guidelineId, guidelineSchema, type Guideline } from "@/lib/assessment/guideline";

// Approved guidelines and the draft in progress live in this browser only (demo): no login, no server.
const APPROVED_KEY = "greenlight-approved-tools-v1";
const DRAFT_KEY = "greenlight-guideline-draft-v1";
const draftSchema = z.object({ basis: z.string(), guideline: guidelineSchema });

function read<T>(key: string, schema: z.ZodType<T>): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? schema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or switched off; the guideline still works for this visit.
  }
}

export const loadApproved = (): Guideline[] => read(APPROVED_KEY, z.array(guidelineSchema)) ?? [];
/** One entry per tool: approving again replaces the earlier guideline. */
export function addApproved(list: readonly Guideline[], guideline: Guideline): Guideline[] {
  const next = [guideline, ...list.filter((g) => g.id !== guideline.id)];
  write(APPROVED_KEY, next);
  return next;
}
export function removeApproved(list: readonly Guideline[], id: string): Guideline[] {
  const next = list.filter((g) => g.id !== id);
  write(APPROVED_KEY, next);
  return next;
}
export const findApproved = (list: readonly Guideline[], toolName: string): Guideline | undefined =>
  toolName.trim() ? list.find((g) => g.id === guidelineId(toolName)) : undefined;

/** The draft is kept only for the facts it was built from. */
export function loadDraft(basis: string): Guideline | null {
  const saved = read(DRAFT_KEY, draftSchema);
  return saved && saved.basis === basis ? saved.guideline : null;
}
export const saveDraft = (basis: string, guideline: Guideline) => write(DRAFT_KEY, { basis, guideline });

// A shared link carries the whole guideline in the part after "#", which is never sent to a server.
export function encodeGuideline(guideline: Guideline): string {
  const bytes = deflateSync(strToU8(JSON.stringify(guideline)));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeGuideline(encoded: string): Guideline | null {
  try {
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = guidelineSchema.safeParse(JSON.parse(strFromU8(inflateSync(bytes))));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
