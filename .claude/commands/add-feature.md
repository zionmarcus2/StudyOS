# /add-feature <description>

Add a new feature to StudyOS. Follow this checklist before writing any code.

## Before coding — clarify
- What view does this feature live in?
- Does it need new state? Where does that state live (component-local vs App-level)?
- Does it need a new Netlify Function? (Only if it requires server-side HTTP — e.g. fetching external APIs that block CORS)
- Does it touch the AI Tutor? If so, update `buildSystem()` to give the tutor context about the feature.

## Coding rules
- Colors: only `C.*` tokens
- No side-stripe borders
- No glassmorphism
- If the feature adds a list of items, rows must use background tint + full border (not a colored left stripe)
- If the feature adds a button, use `C.primary` for the primary action and `C.border` outline for secondary
- If the feature adds new data, store it in component state — no localStorage unless explicitly asked

## After coding
- Run `/design-check` to verify no design rule violations
- Run `/deploy` to push to production
