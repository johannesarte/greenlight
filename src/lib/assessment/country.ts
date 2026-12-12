import { COUNTRIES, EU_COUNTRIES, type Country } from "./schema";

export const COUNTRY_NAMES: Record<Country, string> = {
  AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia",
  DK: "Denmark", EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece",
  HU: "Hungary", IS: "Iceland", IE: "Ireland", IT: "Italy", LV: "Latvia", LI: "Liechtenstein",
  LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", NO: "Norway", PL: "Poland",
  PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden",
  non_eu: "Outside the EU",
  unknown: "Don't know",
};

export const COUNTRY_OPTIONS = COUNTRIES.map((value) => ({ value, label: COUNTRY_NAMES[value] }));

const BY_LANGUAGE: Record<string, Country> = {
  sv: "SE", de: "DE", fi: "FI", da: "DK", nb: "NO", no: "NO", fr: "FR", nl: "NL", it: "IT",
  es: "ES", pl: "PL", pt: "PT", el: "GR", cs: "CZ", hu: "HU", ro: "RO", et: "EE", lv: "LV",
  lt: "LT", sk: "SK", sl: "SI", bg: "BG", hr: "HR", is: "IS",
};

/** A first guess from the browser's languages, e.g. "sv-SE" or "sv". Always editable. */
export function guessCountry(languages: readonly string[]): Country {
  for (const tag of languages) {
    const [language, region] = tag.split("-");
    const code = region?.toUpperCase();
    const match = EU_COUNTRIES.find((c) => c === code);
    if (match) return match;
    const byLanguage = language ? BY_LANGUAGE[language.toLowerCase()] : undefined;
    if (byLanguage) return byLanguage;
  }
  return "unknown";
}
