// ── Design tokens ─────────────────────────────────────────────
// Single source of truth for color + global styles. Both App.jsx and Auth.jsx
// import from here. Per CLAUDE.md: never hardcode colors — always use C.*
export const C = {
  bg:           "oklch(0.07 0.000 0)",
  surface:      "oklch(0.11 0.008 262)",
  card:         "oklch(0.14 0.008 262)",
  cardHover:    "oklch(0.18 0.010 262)",
  border:       "oklch(0.21 0.012 262)",
  borderLight:  "oklch(0.30 0.014 262)",

  primary:      "oklch(0.62 0.20 262)",
  primaryHover: "oklch(0.70 0.20 262)",
  primarySoft:  "oklch(0.62 0.20 262 / 0.15)",
  primaryBg:    "oklch(0.62 0.20 262 / 0.08)",

  accent:       "oklch(0.72 0.19 145)",   // Spotify-green
  accentSoft:   "oklch(0.72 0.19 145 / 0.12)",

  amber:        "oklch(0.80 0.16 75)",
  red:          "oklch(0.64 0.20 25)",
  green:        "oklch(0.72 0.19 145)",

  ink:          "oklch(0.97 0.002 262)",
  muted:        "oklch(0.55 0.014 262)",
  subtle:       "oklch(0.32 0.010 262)",
};

export const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,700;0,9..40,800;0,9..40,900;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.bg}; color: ${C.ink}; font-family: 'DM Sans', system-ui, sans-serif; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 99px; }

  @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse  { 0%,100% { opacity:.35; } 50% { opacity:1; } }
  @keyframes spin   { to { transform: rotate(360deg); } }

  .fade-in { animation: fadeIn 220ms cubic-bezier(0,0,0.2,1); }
  .thinking-dot { animation: pulse 1.4s ease infinite; }
  .thinking-dot:nth-child(2) { animation-delay:.2s; }
  .thinking-dot:nth-child(3) { animation-delay:.4s; }

  button { font-family: inherit; cursor: pointer; }
  input, textarea { font-family: inherit; }

  @media (prefers-reduced-motion: reduce) {
    .fade-in { animation: none; }
    * { transition-duration: 0ms !important; }
  }
`;
