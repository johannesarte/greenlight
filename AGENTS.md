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
- Hand-written legal and policy rules live in `src/rules/rules.json`, validated by `src/rules/validate.ts` and adapted to the existing engine types; `rules.ts` retains the data guide. Why: rules stay reviewable JSON without breaking existing explainable results.
- The engine is pure and deterministic (no AI, no I/O) and every rule change gets a case in the assessment or demo rule tests. Why: the result must be explainable and testable.
- AI is called only in `translate.server.ts` (description → facts), `policy.server.ts` (policy → draft rules) and `vendor.server.ts` (vendor terms lookup); each passes a deterministic check (`validateExtraction`, `checkDrafts`, `checkLookup`). Why: AI only reads, a person approves, the rules decide.
- Extraction fields are `{value, quote, inferred}` with enums from `FIELD_VALUES`; a quote must be in the text, only `INFERABLE_WITHOUT_QUOTE` fields may lack one, and inferred facts show amber until confirmed. Why: vendor facts are never guessed.
- Approved uploaded-policy rules reach the engine as `policyRules`, built from the closed field list in `policy.ts`; the engine drops green ones and forces the policy layer. Why: own policy can only tighten.
- Known tools live in `src/rules/vendors.json`, each fact with quote, source URL and read date; matching is exact name or alias. Why: vendor facts are reviewed data, never an AI's memory.
- `vendor_terms` is `not_found` (unsafe, always red) only when the lookup ran and named no vendor page; a failed lookup is `unknown`. Why: a failure must not look like a finding.
- Changing a field or enum means updating schema, questions, AI JSON schema and rules together, and bumping `SCHEMA_VERSION`.
- Packs load in a fixed order in `engine.ts`: EU base, national pack by `country`, sector packs, own policy; national rules never go in the base pack. Why: EU law is the same text in every member state.
- On the result, red rules and tickable steps are actions; every unknown fact is a question (`ASK_QUESTION`), never an action. Why: they are different work.
- Ticked steps are an engine input (`doneIds`), and only amber rules other than `UNKNOWNS` can be ticked. Why: the light must stay a pure function of facts, never UI state.
- The data guide (which data types may go in) is data in `rules.ts` (`DATA_GUIDE`, first matching level wins) evaluated by the engine; components only render it. Why: it is a decision, so it must be testable like the rules.
- Questions marked `vendorDetail` never become wizard screens; they are filled from pasted vendor text or the check screen, and count as unknowns only when personal data may go in. Why: the step-by-step form must stay short.
- Evidence for a field is dropped when the user changes that field. Why: the data card shows each fact's source.
- `read-document.ts` is imported dynamically and keeps its PDF and Word libraries dynamically imported. Why: browser globals must never enter SSR.
- `/` hosts organisation → use case → policy → review → result; content routes and `/check` redirect remain. Browser state loads after mount under a schema-versioned key and includes checklist confirmations, policy drafts and the vendor check; changes to facts on the Check screen clear confirmations, answering a question on the result keeps them. Why: one-screen steps and saved answers must work without login or server persistence.
- The engine has a core-only unknown-fact scope and a fixed default review date; recommendations never add legal obligations. Why: the short flow must not need extra vendor fields or depend on the clock.
- `DecisionBrief.tsx` is the compact print view; on-screen detail is hidden in print. Why: the decision must fit a brief.
- The look is defined by tokens in `src/styles.css` (light only, no dark theme); the `signal-*` colours are used only for the traffic light, the answers it gives and inferred facts awaiting confirmation, never as decoration. Why: a status colour must always mean a status.
- Scroll and step motion uses `Reveal`/`useInViewOnce` in `src/components/site/Reveal.tsx` and `tw-animate-css` classes, always with a `motion-reduce:` off switch, and content is visible in server HTML. Why: nothing may depend on scripts or motion to be readable.
- The three result layers are collapsed behind "Why?" on screen but always printed. Why: the decision brief must stay traceable.
- AI Act JSON rules store both article links (EUR-Lex article anchor + AI Act Explorer); voluntary frameworks (NIST AI RMF, GPAI Code, liability tip) are `advice` rules with a green light and a `source_url`, and `gpai_code_signed` is never counted as an unknown. Why: voluntary frameworks do not change the light, and laws and policies must stay traceable.
- The faded home-page example (`ExamplePreview.tsx`) is hand-written, `aria-hidden`, `inert`, with no label or pause button (user removed both), no cycling under reduced motion, no engine call. Why: it must not be mistaken for a real answer.
