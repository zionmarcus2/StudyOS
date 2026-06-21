# /add-view <ViewName>

Scaffold a new page/view in StudyOS.

## Steps

1. Create a new function `function <ViewName>({ classes, events, setView })` in `src/App.jsx`, placed before the `App` export at the bottom.
2. Add it to the `renderView()` function in `App`:
   ```js
   if (view === "<viewname>") return <<ViewName> classes={classes} events={events} setView={setView}/>;
   ```
3. Add a nav item to the `navItems` array in `Sidebar`:
   ```js
   { id:"<viewname>", label:"<Label>", icon:"<emoji>" }
   ```
4. The new view must:
   - Wrap content in `<div className="fade-in" style={{ padding:"40px 44px", maxWidth:1100 }}>`
   - Use only `C.*` tokens for colors
   - Have a bold `<h1>` at 28–36px, fontWeight 900
   - Have a muted subtitle at 13–14px, color `C.muted`
   - No side-stripe borders
   - No glassmorphism
5. Run `/deploy` after scaffolding.
