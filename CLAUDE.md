# StudyOS — Project Rules

## What this project is
A web app for college students (18–24) that connects to Canvas via iCal, organizes assignments, and provides an AI Tutor. Deployed on Netlify at https://schloros.netlify.app.

## Stack
- React (Vite) — single file: `src/App.jsx`
- Netlify Functions — `netlify/functions/` (iCal proxy lives here)
- No backend, no database — everything is client-side state
- Fonts: DM Sans (body), JetBrains Mono (code/URLs)

## Design rules (impeccable-enforced)
- **NEVER hardcode hex/rgb/oklch colors inline.** Always reference the `C` token object defined at the top of `App.jsx`.
- **NEVER use side-stripe borders** (a `width:3` or `width:4` div used as a left border accent). Use background tints or full borders instead.
- **NEVER use glassmorphism** (`backdrop-filter: blur`) — it's AI slop.
- **NEVER use gradient text** (`-webkit-text-fill-color: transparent`) on body copy. Only acceptable on the main hero heading if truly necessary.
- Bold means hierarchy, not effects. Increase size contrast and weight contrast before adding visual effects.
- The primary color is `C.primary` (cobalt indigo). The accent/success color is `C.accent` (Spotify green). Do not invent new brand colors.

## Code rules
- All components live in `src/App.jsx` unless the file exceeds 1500 lines — only then split into separate files.
- Always use the `C` token object for every color value.
- Do not add comments explaining what code does — only add comments for non-obvious WHY.
- Do not add error handling for scenarios that can't happen.
- Do not add features beyond what is explicitly requested.

## Deploy rules
- **Always run `npm run build` before `npx netlify deploy --prod`.** Skipping the build deploys stale files.
- After deploying, confirm the new JS bundle hash changed (Vite renames the file on content change).
- The Netlify function `fetch-ical.js` only allows Canvas/Instructure URLs — do not loosen this restriction.

## Canvas iCal integration
- The iCal proxy lives at `/.netlify/functions/fetch-ical?url=<encoded-url>`
- Only `instructure.com` and `canvas` URLs are allowed through the proxy
- iCal parsing happens in `parseICS()` — do not replace this with a library

## AI Tutor
- Calls `https://api.anthropic.com/v1/messages` directly from the browser (client-side key)
- Model: `claude-sonnet-4-6`
- System prompt is built in `buildSystem()` — inject Canvas context there
