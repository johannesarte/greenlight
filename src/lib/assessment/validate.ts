import { EXTRACT_FIELDS, INFERABLE_WITHOUT_QUOTE, isMulti, type RawExtraction } from "./extraction";
import { optionValue, questionFor } from "./questions";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "./schema";

const normalise = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const isSet = (value: string | string[]) => (typeof value === "string" ? value !== "unknown" : value.length > 0);

/**
 * Deterministic check that runs before the rule engine sees anything the AI read.
 * - A value that is not one of the form's options is dropped.
 * - A field with a quote survives only if that quote is in the description or the vendor text
 *   (case-insensitive). This catches invented facts.
 * - A field the AI inferred from context may come without a quote, but only for facts about the
 *   organisation's own use; it is marked `inferred` so the user confirms it.
 */
export function validateExtraction(text: string, raw: RawExtraction, vendorText = ""): { answers: Answers; evidence: Evidence } {
  const haystack = normalise(text);
  const vendorHaystack = normalise(vendorText);
  const answers = emptyAnswers();
  const evidence: Evidence = {};

  for (const key of EXTRACT_FIELDS) {
    const field = raw.fields[key];
    if (!field) continue;
    const given = Array.isArray(field.value) ? field.value : [field.value];
    let values = [...new Set(given.flatMap((v) => optionValue(key, v) ?? []))].filter((v) => v !== "unknown");
    const exclusive = questionFor(key)?.exclusive;
    if (exclusive && values.length > 1) values = values.filter((v) => v !== exclusive);
    const first = values[0];
    if (first === undefined) continue;

    const quote = normalise(field.quote);
    const hasQuote = quote.length >= 2;
    const inDescription = hasQuote && haystack.includes(quote);
    const inVendorText = hasQuote && vendorHaystack.includes(quote);
    if (hasQuote ? !inDescription && !inVendorText : !(field.inferred && INFERABLE_WITHOUT_QUOTE.includes(key))) continue;

    (answers as unknown as Record<FieldKey, string | string[]>)[key] = isMulti(key) ? values : first;
    evidence[key] = {
      quote: hasQuote ? field.quote.trim() : "",
      confidence: field.inferred ? 0.5 : 1,
      ...(field.inferred ? { inferred: true } : {}),
      ...(hasQuote && !inDescription ? { source: "vendor" as const } : {}),
    };
  }

  // The tool must be named in the text. Its vendor may be general knowledge (ChatGPT → OpenAI): the user sees and can change it.
  const anywhere = `${haystack} ${vendorHaystack}`;
  const name = raw.tool.name.trim();
  const vendor = raw.tool.vendor?.trim() || null;
  if (name && anywhere.includes(normalise(name))) answers.tool = { name, vendor };
  else if (vendor && anywhere.includes(normalise(vendor))) answers.tool = { name: "", vendor };

  return { answers, evidence };
}

/**
 * Lays a fresh AI reading over the current answers. What the user chose and what came from the
 * vendor check stay; only empty fields and fields from an earlier reading are replaced.
 */
export function mergeReading(
  current: { answers: Answers; evidence: Evidence },
  read: { answers: Answers; evidence: Evidence },
): { answers: Answers; evidence: Evidence } {
  const answers: Answers = { ...current.answers, tool: { ...current.answers.tool } };
  const evidence: Evidence = { ...current.evidence };
  for (const key of EXTRACT_FIELDS) {
    const proof = current.evidence[key];
    const fromEarlierReading = proof !== undefined && proof.source === undefined;
    if (isSet(current.answers[key]) && !fromEarlierReading) continue;
    (answers as unknown as Record<FieldKey, string | string[]>)[key] = read.answers[key];
    const next = read.evidence[key];
    if (next) evidence[key] = next; else delete evidence[key];
  }
  if (!answers.tool.name.trim() && read.answers.tool.name) answers.tool = { ...read.answers.tool };
  return { answers, evidence };
}
