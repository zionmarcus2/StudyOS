# Deploy Skill

Trigger: user says "deploy", "push to production", "go live", or runs `/deploy`

Steps:
1. `cd ~/Desktop/studyos && npm run build`
2. Confirm build succeeded — check for the new bundle filename
3. `npx netlify deploy --prod`
4. Report the production URL and new bundle hash to the user
5. Remind them to hard-refresh with ⌘+Shift+R if they don't see changes
