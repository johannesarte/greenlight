# Roadmap

Done
- Describe → check → decide flow, in English, for municipalities and companies alike
- Rule engine with EU base (AI Act + GDPR), Sweden, public sector, HR and schools packs, with tests
- AI reading existed in the earlier version; the current requested demo uses no AI calls.
- Country question with national layer (Sweden filled; other EU countries get a not-covered note)
- Checklist that updates the light when steps are ticked, tender requirements, printable decision brief
- Data card on the result (what happens to the data, where it is stored, which data may go in), with vendor facts confirmed manually; only document names are stored in the current demo

Later, from the design document (waiting on the user's go-ahead and priorities)
- The user's and vendor's answers side by side with a conflict turning the field amber
- Upload the organisation's own policy: AI drafts rules with quotes, an admin approves each (current demo: three fixed example municipality rules)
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
