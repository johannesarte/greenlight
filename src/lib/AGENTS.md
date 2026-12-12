## Library rules

- The usage guideline is built by the pure `buildGuideline` in `src/lib/assessment/guideline.ts` from the answers, the assessment and a passed-in date; lines from rules or data-guide decisions are `fixed`, a person's edits are `edited`, and neither is ever sent to AI. Why: the guideline must not contain invented rules.
- Approved guidelines and the draft live in localStorage via `src/lib/approved-tools.ts`; a shared link carries the whole guideline in the URL fragment, read by `/guideline`. Why: the demo has no login or server storage.
