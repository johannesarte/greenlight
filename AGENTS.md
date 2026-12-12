<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All code is TypeScript (TanStack Start); there is no Python service. Why: the hosting runs only this stack.
- Rules live as data in `src/lib/assessment/rules.ts` (id, pack, layer, law, article, source_url, reviewed, when, then); `engine.ts` only matches conditions and holds no law text. Why: rules must be reviewable and dated.
- The engine is pure and deterministic (no AI, no I/O) and every rule change gets a case in `src/test/assessment.test.ts`. Why: the result must be explainable and testable.
- AI appears only in `src/lib/translate.server.ts`, filling the schema in `src/lib/assessment/schema.ts`; its output always passes `validateExtraction` before reaching the engine. Why: catches invented facts.
- Changing a field or enum means updating schema, questions, AI JSON schema and rules together, and bumping `SCHEMA_VERSION`.
- Packs load in a fixed order in `engine.ts`: EU base, national pack by `country`, sector packs, own policy; national rules never go in the base pack. Why: EU law is the same text in every member state.
- Ticked steps are an engine input (`doneIds`), and only amber rules other than `UNKNOWNS` can be ticked. Why: the light must stay a pure function of facts, never UI state.
- The data guide (which data types may go in) is data in `rules.ts` (`DATA_GUIDE`, first matching level wins) evaluated by the engine; components only render it. Why: it is a decision, so it must be testable like the rules.
- Questions marked `vendorDetail` never become wizard screens; they are filled from pasted vendor text or the check screen, and count as unknowns only when personal data may go in. Why: the step-by-step form must stay short.
- Evidence for a field is dropped when the user changes that field. Why: the data card shows each fact's source.
- Vendor files (PDF, .docx) are turned into text in the browser by `src/lib/read-document.ts`, with its libraries imported inside the function; only the text goes to the server. Why: pdf.js needs browser globals, and the file itself should not leave the browser.
- The page background is the Hazeglow canvas in `src/components/Backdrop.tsx`; text placed straight on it uses the `backdrop-*` tokens, and all step content sits inside the paper sheet in `src/routes/index.tsx`. Why: the gradient is dark, the components are written for paper.
- Card surfaces use the `glass-card` utility and the page sheet `glass-sheet` (both in `src/styles.css`); only the sheet has `backdrop-filter`. Why: one blur layer over an animated canvas stays cheap, and the opacity that keeps ink readable is set in one place.
- The app renders in the `.dark` token set (class on the page wrapper), defined inside `@media screen` in `src/styles.css`. Why: the printed decision brief must stay dark ink on white.
