# Greenlight

**Can we use this AI tool?** Greenlight gives decision makers in municipalities and companies a clear **green, amber or red** answer, checked against the **EU AI Act**, **GDPR** and **national law**, with the reason and the source for every requirement.

Live: https://trygreenlight.lovable.app

## How it works

1. **Organisation** – country and kind of organisation.
2. **Use case** – describe in a few sentences what the tool will be used for. Anything the description did not answer is asked one question at a time.
3. **Policy** – optionally upload your own policy (PDF or Word); it can only make the result stricter.
4. **Check** – review the facts, each with the quote it was read from. Inferred facts are marked for confirmation.
5. **Result** – the traffic light, what is left to fix, questions to ask the vendor, a data card (which data may go in), a printable decision brief and a usage guideline you can approve and download.

No login. Answers are saved in the visitor's own browser only.

## Principle: AI reads, rules decide

The result is never generated. It comes from a small, deterministic rule engine and hand-written, reviewed rules.

- **AI only reads**: the description into facts, your policy into draft rules, vendor terms from the web, and optional rewording of guideline lines.
- **Every AI output passes a deterministic check** before it is used (for example, a quote must be found in the text).
- **A person approves**, and the same facts always give the same light.
- **Worst light wins**, across three layers: law, recommendation, own policy.
- **"Don't know" is never green**: unknown facts become questions, not actions.

## Rules and vendors

| What | Where |
| --- | --- |
| Rules (law, article, source link, review date, condition, light) | `src/rules/rules.json` |
| Known tools and their published terms, each with quote, URL and read date | `src/rules/vendors.json` |
| Rule engine (pure, no AI, no I/O) | `src/lib/assessment/engine.ts` |
| Fields and allowed values | `src/lib/assessment/schema.ts` |
| AI calls | `src/lib/{translate,policy,vendor,guideline}.server.ts` |

Rule packs load in a fixed order: EU base, national pack by country, sector packs, own policy. National rules currently exist for Sweden only; other countries get the shared EU rules.

To add or change a rule, edit `rules.json` and add a test case for it in `src/test/`. To add a known tool, add it to `vendors.json` with a quote and source URL for every fact.

## Run it locally

Requires Node.js.

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev      # http://localhost:8080
npm test         # rule and engine tests
```

The AI steps (reading the description, the policy and vendor terms) need Lovable's AI key and do not work locally without it. The rules, the three demo cases on the Check step and the result work without AI.

## Tech

TypeScript, React, TanStack Start, Tailwind CSS, shadcn/ui, Vitest. Built with [Lovable](https://lovable.dev) at Fixathon Lund 2026.

## Disclaimer

Greenlight is decision support, not legal advice. Rules and vendor facts carry a review date and can become outdated; check the linked sources before a final decision.
