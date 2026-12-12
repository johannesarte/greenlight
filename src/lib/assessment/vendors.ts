import { TOOL_CATALOG, type CatalogTool } from "@/rules/vendors";
import type { Answers, Evidence } from "./schema";

export const VENDOR_FACT_FIELDS = ["data_location", "vendor_trains_on_data"] as const;
export type VendorFactField = (typeof VENDOR_FACT_FIELDS)[number];
export const VENDOR_FACT_VALUES: Record<VendorFactField, readonly string[]> = {
  data_location: ["eu", "non_eu"],
  vendor_trains_on_data: ["yes", "no", "opt_out"],
};

/**
 * What we know about where the vendor facts come from.
 * "unsafe": the lookup ran and found no published terms. "unknown": it could not be checked.
 */
export type VendorStatus = "none" | "catalog" | "looking" | "found" | "unsafe" | "unknown";
export interface VendorCheck {
  status: VendorStatus;
  /** Tool and vendor name the status belongs to, so a renamed tool is checked again. */
  key: string;
  toolId?: string;
  documents: { title: string; url: string }[];
}
export const NO_VENDOR: VendorCheck = { status: "none", key: "", documents: [] };

export const normalise = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
export const vendorKey = (tool: Answers["tool"]) => `${normalise(tool.name)}|${normalise(tool.vendor ?? "")}`;

/** Exact name or alias only: a near miss must go to the lookup, not borrow another tool's facts. */
export function findCatalogTool(name: string): CatalogTool | undefined {
  const wanted = normalise(name);
  if (!wanted) return undefined;
  return TOOL_CATALOG.find((tool) => normalise(tool.name) === wanted || tool.aliases.includes(wanted));
}

export interface VendorFact { field: VendorFactField; value: string; quote: string; url: string }

/** Facts from the vendor replace earlier vendor-sourced facts, but never an answer the user gave. */
export function applyVendorFacts(
  answers: Answers, evidence: Evidence, facts: readonly VendorFact[], source: "catalog" | "web", terms: Answers["vendor_terms"],
): { answers: Answers; evidence: Evidence } {
  const next: Answers = { ...answers, vendor_terms: terms };
  const proof: Evidence = { ...evidence };
  for (const field of VENDOR_FACT_FIELDS) {
    const from = proof[field]?.source;
    if (from === "catalog" || from === "web") { delete proof[field]; next[field] = "unknown"; }
  }
  for (const fact of facts) {
    if (next[fact.field] !== "unknown" || !VENDOR_FACT_VALUES[fact.field].includes(fact.value)) continue;
    (next as Record<VendorFactField, string>)[fact.field] = fact.value;
    proof[fact.field] = { quote: fact.quote, confidence: 1, source, url: fact.url };
  }
  return { answers: next, evidence: proof };
}

export const catalogFacts = (tool: CatalogTool): VendorFact[] => VENDOR_FACT_FIELDS.flatMap((field) => {
  const fact = tool.facts[field];
  return fact ? [{ field, value: fact.value, quote: fact.quote, url: fact.source_url }] : [];
});

/**
 * Deterministic check on what the AI lookup returns. A document counts only if its page really
 * loaded, and a fact survives only if its quote is on the page it names. Everything else is dropped.
 */
export function checkLookup(
  claimed: { documents: readonly { title: string; url: string }[]; facts: readonly VendorFact[] },
  pages: ReadonlyMap<string, string>,
): { documents: { title: string; url: string }[]; facts: VendorFact[] } {
  const documents = claimed.documents.filter((doc) => pages.has(doc.url));
  const facts = claimed.facts.filter((fact) => {
    const quote = normalise(fact.quote);
    return quote.length >= 12 && VENDOR_FACT_VALUES[fact.field].includes(fact.value) &&
      normalise(pages.get(fact.url) ?? "").includes(quote);
  });
  return { documents, facts };
}
