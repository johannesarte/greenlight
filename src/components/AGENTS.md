## Component rules

- `DecisionBrief.tsx` is the compact print view; on-screen detail is hidden in print. Why: the decision must fit a brief.
- The three result layers are collapsed behind "Why?" on screen but always printed. Why: the decision brief must stay traceable.
- The faded home-page example (`ExamplePreview.tsx`) is hand-written, `aria-hidden`, `inert`, with no label or pause button (user removed both), no cycling under reduced motion, no engine call. Why: it must not be mistaken for a real answer.
- While `GuidelinePanel` is open, `html.print-guideline` makes print show only the guideline; print is always light. Why: one print path for the decision brief and the guideline.
- The wordmark is the `Logo` component (text plus a green dot from `--logo-dot`), never an image. Why: it must follow light and dark mode.
