# /design-check

Run an impeccable design audit on the current state of `src/App.jsx`.

## Steps

1. Read `src/App.jsx`
2. Check for each banned pattern and flag any violations:
   - Side-stripe borders (a div with `width:3` or `width:4` used as a decorative left border)
   - Hardcoded hex/rgb colors outside of the `C` token object
   - Glassmorphism (`backdrop-filter`)
   - Gradient text on body copy (`-webkit-text-fill-color: transparent` outside hero heading)
   - Purple-to-blue gradients used as the primary brand treatment
3. Check hierarchy:
   - Is there a clear dominant element (largest font, highest weight)?
   - Is there at least a 3x size difference between the largest and smallest text?
   - Do heading weights use 700–900? Body text 400–500?
4. Check color usage:
   - All colors reference `C.*` tokens
   - `C.primary` (cobalt) is the main interactive color
   - `C.accent` (green) is used only for success/live states
5. Report findings as a short list: ✅ passing, ⚠️ needs attention, ❌ violation
