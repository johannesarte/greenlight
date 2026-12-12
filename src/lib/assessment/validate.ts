import { FIELD_KEYS, emptyAnswers, type Answers, type Evidence, type FieldKey } from "./schema";

export interface RawEvidence {
  field: string;
  quote: string;
  confidence: number;
}

const normalise = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Deterministic check that runs before the rule engine sees anything the AI read.
 * A field survives only if its quote really appears in the user's description or in the vendor
 * text they pasted; otherwise it is reset to "unknown", which the engine treats as amber.
 * This catches invented facts.
 */
export function validateExtraction(
  text: string,
  answers: Answers,
  rawEvidence: readonly RawEvidence[],
  vendorText = "",
): { answers: Answers; evidence: Evidence } {
  const haystack = normalise(text);
  const vendorHaystack = normalise(vendorText);
  const blank = emptyAnswers();
  const evidence: Evidence = {};
  const clean: Answers = { ...answers, tool: { ...answers.tool } };

  const reset = <K extends FieldKey>(key: K) => {
    clean[key] = blank[key];
  };

  for (const key of FIELD_KEYS) {
    const value = answers[key];
    const isSet = typeof value === "string" ? value !== "unknown" : value.length > 0;
    if (!isSet) continue;
    const found = rawEvidence.find((e) => e.field === key);
    const quote = found ? normalise(found.quote) : "";
    const inDescription = quote.length >= 2 && haystack.includes(quote);
    const inVendorText = quote.length >= 2 && vendorHaystack.includes(quote);
    if (!inDescription && !inVendorText) {
      reset(key);
      continue;
    }
    evidence[key] = {
      quote: found?.quote.trim() ?? "",
      confidence: Math.min(1, Math.max(0, found?.confidence ?? 0)),
      ...(inDescription ? {} : { source: "vendor" as const }),
    };
  }

  const anywhere = `${haystack} ${vendorHaystack}`;
  if (!anywhere.includes(normalise(clean.tool.name))) clean.tool.name = "";
  if (clean.tool.vendor !== null && !anywhere.includes(normalise(clean.tool.vendor)))
    clean.tool.vendor = null;

  return { answers: clean, evidence };
}
