# Roadmap

Done
- Describe → check → decide flow, in English, for municipalities and companies alike
- Rule engine with EU base (AI Act + GDPR), Sweden, public sector, HR and schools packs, with tests
- AI reads the uploaded policy and looks up unknown vendors' terms; the description reader is inactive.
- Country question with national layer (Sweden filled; other EU countries get a not-covered note)
- Checklist that updates the light when steps are ticked, tender requirements, printable decision brief
- Data card on the result (what happens to the data, where it is stored, which data may go in), with vendor facts confirmed manually; only document names are stored in the current demo

Later, from the design document (waiting on the user's go-ahead and priorities)
- The user's and vendor's answers side by side with a conflict turning the field amber
- Watching official sources for law changes

Look (12 Dec 2026)
- Redesign from the user's brief: light Nordic editorial style, check and supporting sections at /; /check redirects to /, pages For municipalities and About
- Home page: no hero photo, the check starts directly at the top (user request)
- Sources from design-3.pdf: done for EUR-Lex article links, AI Act Explorer, Riksdagen, NIST AI RMF, GPAI Code, Product Liability Directive
- Sources not used yet (need real content chosen with the user): TED procurement notices for tender wording, a real incident beside each rule (AI Incident Database, OECD), MIT risk category tags, FLI checker comparison, Cellar/Riksdagen change watching, AGORA/OECD.AI for other countries
- Faded example result above the headline on the home page (done)
- [x] New order for the check (Alexander, 12 Dec): 1 choose country, 2 choose type of organisation (startup etc.), 3 then run the check

Current request
- [x] Combine the five-screen demo flow with the existing English app and browser saving.
- [x] Move hand-written rules to JSON and test every requested rule and demo verdict.
- [x] Keep the data card, live checklist, sources, and printable brief; disable AI calls in the flow.
- [x] Make the faded background example cycle faster.
- [x] Restore the Greenlight name throughout the app.
- [x] Start with an empty country field instead of preselecting Sweden.
- [x] Remove unnecessary Don’t know choices from organisation and country.
- [x] Make the app general: EU law for all supported countries, national additions only where covered.
- [x] Show the law and article at risk directly beside each unmet requirement, with its source link.

Policy upload and known vendors (Johannes, 12 Dec 2026, design-4.pdf)
- [x] Replace the vendor document step with upload of the organisation's own policy: AI drafts rules with quotes, the user approves each.
- [x] Catalog of known tools with facts from the vendors' published terms; unknown tools are looked up by AI on the web.
- [x] Vendor with no published terms found is flagged unsafe and always gives red (user's answer); a failed lookup stays unknown.

Result checklist in two parts (Alexander, 12 Dec 2026)
- [x] Part 1 "What's left to fix (N)": real actions only, progress bar, owner badge, "Blocks yes"/"Needed" tag, blockers first, "Why?" expander.
- [x] Part 2 "Questions to ask the vendor (N)": one plain question per unknown fact with inline answer, "Copy email to vendor" modal.
- [x] Empty state: "Nothing left – you're clear to go".

Open after these two requests
- Tool catalog (6 tools) and the two "no published terms" rules need a person's review before real use.
- Vendor lookup fills only data location and training; other vendor facts stay manual.

Usage guideline (Johannes, 12 Dec 2026)
- [x] "Create usage guideline" on green or fully ticked amber: template filled from facts, rules and data card; side panel with inline editing; approve, download, copy link; approved tools list and "already approved" note.

New logo and dark mode (Alexander, 12 Dec 2026)
- [x] Use the uploaded logo in the header and as the browser-tab icon.
- [x] Add a dark mode the visitor can switch on (earlier rule was light only; memory said no logo icon in the header).

Open after these requests
- The guideline has no organisation name field yet: the title says "our organisation" until edited.
- The data guide follows the facts, not ticked steps, so a ticked "sign the agreement" still lists personal data under "Never put in" until the fact is changed.

Follow-up questions (Johannes, 12 Dec 2026)
- [x] After the description is read, ask what it did not answer, one question per screen, before Policy and Check.
