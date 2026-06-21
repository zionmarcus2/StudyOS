# /deploy

Build the project and deploy to Netlify production.

## Steps

1. Run `npm run build` in `~/Desktop/studyos`
2. Confirm the build succeeded and note the new JS bundle filename (e.g. `index-XXXXXXXX.js`)
3. Run `npx netlify deploy --prod` in `~/Desktop/studyos`
4. Confirm the Production URL is https://schloros.netlify.app
5. Tell the user: the new bundle hash, the deploy URL, and to hard-refresh with ⌘+Shift+R

## Rules
- Never skip the build step. Deploying without building pushes stale code.
- If the bundle hash is unchanged after build, the source didn't change — tell the user instead of deploying.
