import { useState, useRef, useEffect } from "react";

// ── Design tokens ─────────────────────────────────────────────
const C = {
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

const STYLES = `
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

const CLASS_COLORS = ["#5B7FFF","#34D399","#FBBF24","#F87171","#A78BFA","#FB923C","#38BDF8","#F472B6"];
const FILE_ICONS = {
  pdf: { icon: "📄", label: "PDF", color: "#F87171" },
  ppt: { icon: "📊", label: "PPT", color: "#FB923C" },
  pptx: { icon: "📊", label: "PPT", color: "#FB923C" },
  audio: { icon: "🎧", label: "Audio", color: "#A78BFA" },
  article: { icon: "📰", label: "Article", color: "#34D399" },
  doc: { icon: "📝", label: "Doc", color: "#38BDF8" },
  docx: { icon: "📝", label: "Doc", color: "#38BDF8" },
};

// ── iCal parser ───────────────────────────────────────────────
function parseICS(text) {
  const events = [];
  const blocks = text.split("BEGIN:VEVENT");
  blocks.slice(1).forEach(block => {
    const get = (key) => {
      const match = block.match(new RegExp(`${key}[^:]*:([^\\r\\n]+)`));
      return match ? match[1].trim() : "";
    };
    const dtstart = get("DTSTART");
    const summary = get("SUMMARY").replace(/\\,/g, ",").replace(/\\n/g, " ");
    const description = get("DESCRIPTION").replace(/\\,/g, ",").replace(/\\n/g, " ");
    const location = get("LOCATION");
    const uid = get("UID");

    // Parse date
    let date = null;
    try {
      if (dtstart.includes("T")) {
        const y = dtstart.slice(0,4), mo = dtstart.slice(4,6), d = dtstart.slice(6,8);
        const h = dtstart.slice(9,11), mi = dtstart.slice(11,13);
        date = new Date(`${y}-${mo}-${d}T${h}:${mi}:00`);
      } else if (dtstart.length >= 8) {
        const y = dtstart.slice(0,4), mo = dtstart.slice(4,6), d = dtstart.slice(6,8);
        date = new Date(`${y}-${mo}-${d}T23:59:00`);
      }
    } catch {}

    if (summary && date) {
      events.push({ uid, summary, description, location, date });
    }
  });
  return events;
}

function extractCourseFromEvent(summary) {
  // Canvas usually prepends course name in brackets or uses patterns like "[PSY-P 101]"
  const bracket = summary.match(/\[([^\]]+)\]/);
  if (bracket) return bracket[1];
  return null;
}

function groupEventsByCourse(events) {
  const courseMap = {};
  events.forEach(ev => {
    const course = extractCourseFromEvent(ev.summary) || "General";
    if (!courseMap[course]) courseMap[course] = [];
    courseMap[course].push(ev);
  });
  return courseMap;
}

// ── Utilities ─────────────────────────────────────────────────
function Badge({ children, color = C.primary }) {
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", padding:"2px 9px",
      background:C.primarySoft, color:C.ink,
      borderRadius:99, fontSize:11, fontWeight:600,
      border:`1px solid ${C.border}`,
    }}>
      {children}
    </span>
  );
}
function ProgressBar({ value, color = C.primary }) {
  return (
    <div style={{ background:C.border, borderRadius:99, height:3, overflow:"hidden" }}>
      <div style={{ width:`${Math.min(100,value)}%`, height:"100%", background:color, borderRadius:99, transition:"width .4s ease-out" }} />
    </div>
  );
}
function Spinner({ size = 16 }) {
  return <div style={{ width:size, height:size, border:`2px solid ${C.border}`, borderTopColor:C.primary, borderRadius:"50%", animation:"spin .6s linear infinite", flexShrink:0 }} />;
}
function formatDate(date) {
  if (!date) return "";
  return date.toLocaleDateString("en-US", { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" });
}
function isUpcoming(date) {
  const now = new Date();
  const diff = date - now;
  return diff > 0 && diff < 1000 * 60 * 60 * 24 * 14; // within 2 weeks
}
function isPast(date) { return date < new Date(); }
function daysUntil(date) {
  const diff = date - new Date();
  const days = Math.ceil(diff / (1000*60*60*24));
  if (days < 0) return "Past due";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days}d`;
}

// ── Canvas Setup Screen ───────────────────────────────────────
function CanvasSetup({ onImport }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleImport = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError("");

    try {
      const proxyUrl = `/.netlify/functions/fetch-ical?url=${encodeURIComponent(url.trim())}`;
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(10000) });
      if (res.ok) {
        const text = await res.text();
        if (text.includes("BEGIN:VCALENDAR")) {
          const events = parseICS(text);
          onImport(events, url.trim());
          setLoading(false);
          return;
        }
      }
    } catch {}

    // Proxy failed — show manual paste fallback
    setError("CORS_BLOCKED");
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:C.bg, padding:24 }}>
      <div style={{ maxWidth:480, width:"100%" }} className="fade-in">

        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:36 }}>
          <div style={{ width:40, height:40, background:C.primary, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:"#fff" }}>✦</div>
          <div>
            <div style={{ fontWeight:800, fontSize:22, letterSpacing:"-.5px" }}>StudyOS</div>
            <div style={{ fontSize:12, color:C.muted, marginTop:1 }}>Your AI-powered campus companion</div>
          </div>
        </div>

        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:28 }}>
          <h2 style={{ fontSize:18, fontWeight:700, marginBottom:6 }}>Connect your Canvas Calendar</h2>
          <p style={{ fontSize:13, color:C.muted, lineHeight:1.65, marginBottom:22 }}>
            Paste your iCal feed URL and StudyOS pulls in your assignments and due dates automatically.
          </p>

          <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:10, padding:14, marginBottom:20, fontSize:12, color:C.muted, lineHeight:1.8 }}>
            <div style={{ fontWeight:600, color:C.ink, marginBottom:6 }}>How to get your iCal URL</div>
            <div>1. Go to <span style={{ color:C.primary, fontWeight:600 }}>canvas.iu.edu</span> → Calendar</div>
            <div>2. Scroll bottom-right → click <strong style={{color:C.ink}}>"Calendar Feed"</strong></div>
            <div>3. Copy the URL and paste it below</div>
          </div>

          <input
            value={url} onChange={e => setUrl(e.target.value)}
            placeholder="https://iu.instructure.com/feeds/calendars/user_..."
            style={{
              width:"100%", padding:"11px 14px",
              background:C.surface, border:`1px solid ${error ? C.red : C.border}`,
              borderRadius:10, color:C.ink, fontSize:12, outline:"none",
              marginBottom: error ? 10 : 16,
              fontFamily:"'JetBrains Mono', monospace",
              transition:"border-color 150ms",
            }}
            onFocus={e => { if(!error) e.target.style.borderColor = C.primary; }}
            onBlur={e => { if(!error) e.target.style.borderColor = C.border; }}
          />

          {error && error !== "CORS_BLOCKED" && (
            <div style={{ fontSize:12, color:C.red, marginBottom:12 }}>⚠ {error}</div>
          )}

          {error === "CORS_BLOCKED" && (
            <div style={{ background:C.surface, border:`1px solid ${C.red}`, borderRadius:10, padding:16, marginBottom:16 }}>
              <div style={{ fontSize:13, fontWeight:600, color:C.red, marginBottom:8 }}>⚠ Browser security blocked the request</div>
              <div style={{ fontSize:12, color:C.muted, lineHeight:1.7, marginBottom:10 }}>
                Open your iCal URL in a new tab, select all (⌘A), copy (⌘C), then paste the raw text below.
              </div>
              <textarea
                placeholder="Paste raw iCal text here (starts with BEGIN:VCALENDAR)..."
                onChange={e => {
                  const text = e.target.value.trim();
                  if (text.includes("BEGIN:VCALENDAR")) {
                    const events = parseICS(text);
                    onImport(events, url.trim());
                  }
                }}
                style={{
                  width:"100%", marginTop:8, padding:"10px 12px", background:C.bg,
                  border:`1px solid ${C.border}`, borderRadius:8, color:C.ink,
                  fontSize:12, outline:"none", resize:"vertical", minHeight:80,
                  fontFamily:"'JetBrains Mono', monospace",
                }}
              />
            </div>
          )}

          {error !== "CORS_BLOCKED" && (
            <button onClick={handleImport} disabled={!url.trim() || loading} style={{
              width:"100%", padding:"12px",
              background: url.trim() && !loading ? C.primary : C.border,
              border:"none", borderRadius:10, color:"#fff", fontSize:14, fontWeight:600,
              cursor: url.trim() && !loading ? "pointer" : "not-allowed",
              opacity: url.trim() && !loading ? 1 : 0.5,
              display:"flex", alignItems:"center", justifyContent:"center", gap:8,
              transition:"background 150ms, opacity 150ms",
            }}>
              {loading ? <><Spinner /> Connecting...</> : "Connect Canvas Calendar"}
            </button>
          )}

          <button onClick={() => onImport([], "demo")} style={{
            width:"100%", marginTop:8, padding:"11px",
            background:"transparent", border:`1px solid ${C.border}`,
            borderRadius:10, color:C.muted, fontSize:13, cursor:"pointer",
            transition:"border-color 150ms, color 150ms",
          }}
            onMouseEnter={e=>{ e.currentTarget.style.borderColor=C.borderLight; e.currentTarget.style.color=C.ink; }}
            onMouseLeave={e=>{ e.currentTarget.style.borderColor=C.border; e.currentTarget.style.color=C.muted; }}
          >
            Try with demo data →
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────
function Sidebar({ view, setView, classes, onReset }) {
  const navItems = [
    { id:"dashboard", label:"Dashboard", icon:"⊞" },
    { id:"assignments", label:"Assignments", icon:"✓" },
    { id:"materials", label:"Materials", icon:"📁" },
    { id:"tutor", label:"AI Tutor", icon:"✦" },
    { id:"planner", label:"Planner", icon:"📅" },
  ];
  return (
    <aside style={{ width:220, minHeight:"100vh", background:C.surface, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", padding:"20px 0", flexShrink:0 }}>

      <div style={{ padding:"0 16px 20px", borderBottom:`1px solid ${C.border}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:32, height:32, background:C.primary, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, color:"#fff" }}>✦</div>
          <div>
            <div style={{ fontWeight:700, fontSize:14, letterSpacing:"-.3px" }}>StudyOS</div>
            <div style={{ fontSize:10, color:C.accent, marginTop:1 }}>● Canvas connected</div>
          </div>
        </div>
      </div>

      <nav style={{ padding:"12px 8px", flex:1 }}>
        {navItems.map(item => {
          const active = view===item.id;
          return (
            <button key={item.id} onClick={() => setView(item.id)} style={{
              width:"100%", display:"flex", alignItems:"center", gap:10, padding:"9px 12px",
              background: active ? C.primarySoft : "transparent",
              border:`1px solid ${active ? C.primary : "transparent"}`,
              borderRadius:8, color: active ? C.ink : C.muted,
              fontWeight: active ? 600 : 400, fontSize:13, cursor:"pointer", marginBottom:2, textAlign:"left",
              transition:"background 150ms, color 150ms",
            }}
              onMouseEnter={e=>{ if(!active){ e.currentTarget.style.background=C.card; e.currentTarget.style.color=C.ink; }}}
              onMouseLeave={e=>{ if(!active){ e.currentTarget.style.background="transparent"; e.currentTarget.style.color=C.muted; }}}
            >
              <span style={{ fontSize:14, width:18, textAlign:"center" }}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}

        <div style={{ margin:"16px 0 6px 12px", fontSize:10, color:C.subtle, letterSpacing:1, fontWeight:600, textTransform:"uppercase" }}>Courses</div>
        {classes.map(cls => {
          const active = view==="class-"+cls.id;
          return (
            <button key={cls.id} onClick={() => setView("class-"+cls.id)} style={{
              width:"100%", display:"flex", alignItems:"center", gap:8, padding:"7px 12px",
              background: active ? C.card : "transparent",
              border:"1px solid transparent",
              borderRadius:8, color: active ? C.ink : C.muted,
              fontSize:12, cursor:"pointer", marginBottom:1, textAlign:"left", fontWeight: active ? 500 : 400,
              transition:"background 150ms, color 150ms",
            }}
              onMouseEnter={e=>{ if(!active){ e.currentTarget.style.background=C.card; e.currentTarget.style.color=C.ink; }}}
              onMouseLeave={e=>{ if(!active){ e.currentTarget.style.background="transparent"; e.currentTarget.style.color=C.muted; }}}
            >
              <span style={{ width:6, height:6, borderRadius:"50%", background:cls.color, flexShrink:0 }} />
              <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{cls.code || cls.name}</span>
            </button>
          );
        })}
      </nav>

      <div style={{ padding:"12px 16px", borderTop:`1px solid ${C.border}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:C.primary, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#fff" }}>M</div>
          <div>
            <div style={{ fontSize:12, fontWeight:600 }}>Marcus</div>
            <div style={{ fontSize:10, color:C.muted }}>Indiana University</div>
          </div>
        </div>
        <button onClick={onReset} style={{ fontSize:11, color:C.subtle, background:"none", border:"none", cursor:"pointer", padding:0, transition:"color 150ms" }}
          onMouseEnter={e=>e.currentTarget.style.color=C.muted}
          onMouseLeave={e=>e.currentTarget.style.color=C.subtle}
        >↩ Reconnect Canvas</button>
      </div>
    </aside>
  );
}

// ── Class Card Patterns (decorative SVG backgrounds) ──────────
const CARD_PATTERNS = [
  `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.08'%3E%3Ccircle cx='30' cy='30' r='20'/%3E%3Ccircle cx='0' cy='0' r='20'/%3E%3Ccircle cx='60' cy='60' r='20'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
  `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.07'%3E%3Cpath d='M0 0h20v20H0zM20 20h20v20H20z'/%3E%3C/g%3E%3C/svg%3E")`,
  `url("data:image/svg+xml,%3Csvg width='52' height='26' viewBox='0 0 52 26' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.07'%3E%3Cpath d='M10 10c0-2.21-1.79-4-4-4-3.314 0-6-2.686-6-6h2c0 2.21 1.79 4 4 4 3.314 0 6 2.686 6 6 0 2.21 1.79 4 4 4 3.314 0 6 2.686 6 6 0 2.21 1.79 4 4 4v2c-3.314 0-6-2.686-6-6 0-2.21-1.79-4-4-4-3.314 0-6-2.686-6-6zm25.464-1.95l8.486 8.486-1.414 1.414-8.486-8.486 1.414-1.414z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cpath fill='%23ffffff' fill-opacity='0.07' d='M0 0l60 60H0z'/%3E%3C/svg%3E")`,
  `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.07' fill-rule='evenodd'%3E%3Ccircle cx='3' cy='3' r='3'/%3E%3Ccircle cx='13' cy='13' r='3'/%3E%3C/g%3E%3C/svg%3E")`,
];

const CLASS_EMOJIS = ["📊","🧠","📐","📈","✍️","🔬","🌍","💻"];

// ── Dashboard ─────────────────────────────────────────────────
function Dashboard({ classes, events, setView }) {
  const now = new Date();
  const upcoming = events.filter(e => e.date > now).sort((a,b)=>a.date-b.date).slice(0,5);
  const overdue = events.filter(e => e.date < now).length;
  const thisWeek = events.filter(e => { const d=e.date-now; return d>0 && d<1000*60*60*24*7; }).length;

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="fade-in" style={{ padding:"40px 44px", maxWidth:1100 }}>

      {/* ── Hero greeting — dominant, commanding ── */}
      <div style={{ marginBottom:48 }}>
        <p style={{ fontSize:13, color:C.muted, fontWeight:400, marginBottom:12, letterSpacing:.2 }}>
          {now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}
        </p>
        <h1 style={{ fontSize:52, fontWeight:900, letterSpacing:"-1.5px", lineHeight:1.05, color:C.ink, textWrap:"balance" }}>
          {greeting},<br/>Marcus 👋
        </h1>
        <div style={{ display:"flex", alignItems:"center", gap:16, marginTop:16 }}>
          {thisWeek > 0 && (
            <span style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 14px", background:C.primaryBg, border:`1px solid ${C.primary}`, borderRadius:99, fontSize:13, fontWeight:600, color:C.ink }}>
              ⚡ {thisWeek} due this week
            </span>
          )}
          {overdue > 0 && (
            <span style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 14px", background:`oklch(0.64 0.20 25 / 0.10)`, border:`1px solid ${C.red}`, borderRadius:99, fontSize:13, fontWeight:600, color:C.red }}>
              {overdue} overdue
            </span>
          )}
          {thisWeek === 0 && overdue === 0 && (
            <span style={{ fontSize:14, color:C.muted }}>You're all caught up. Stay ahead.</span>
          )}
        </div>
      </div>

      {/* ── Course grid ── */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:18 }}>
        <h2 style={{ fontSize:20, fontWeight:800, letterSpacing:"-.4px" }}>My Courses</h2>
        <button onClick={()=>setView("assignments")} style={{ fontSize:13, color:C.primary, background:"none", border:"none", fontWeight:600, transition:"color 150ms" }}
          onMouseEnter={e=>e.currentTarget.style.color=C.primaryHover}
          onMouseLeave={e=>e.currentTarget.style.color=C.primary}
        >All assignments →</button>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(260px, 1fr))", gap:16, marginBottom:48 }}>
        {classes.map((cls,i)=>{
          const clsEvents = events.filter(e=>
            e.summary.toLowerCase().includes(cls.name.toLowerCase()) ||
            (cls.code && e.summary.toLowerCase().includes(cls.code.split(" ")[0].toLowerCase()))
          );
          const nextDue = clsEvents.filter(e=>e.date>now).sort((a,b)=>a.date-b.date)[0];
          return (
            <div key={cls.id} onClick={()=>setView("class-"+cls.id)} style={{
              cursor:"pointer", borderRadius:12, overflow:"hidden",
              background:C.card, border:`1px solid ${C.border}`,
              transition:"border-color 150ms, transform 150ms",
            }}
              onMouseEnter={e=>{ e.currentTarget.style.borderColor=C.borderLight; e.currentTarget.style.transform="translateY(-3px)"; }}
              onMouseLeave={e=>{ e.currentTarget.style.borderColor=C.border; e.currentTarget.style.transform="none"; }}
            >
              {/* Bold color band — tall, full-bleed */}
              <div style={{
                height:120, background:cls.color,
                backgroundImage: CARD_PATTERNS[i % CARD_PATTERNS.length],
                backgroundSize:"cover", padding:"16px 18px",
                display:"flex", flexDirection:"column", justifyContent:"flex-end",
              }}>
                <p style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,.6)", letterSpacing:1.2, textTransform:"uppercase", marginBottom:4 }}>{cls.code}</p>
                <p style={{ fontSize:17, fontWeight:800, color:"#fff", lineHeight:1.2, textWrap:"balance" }}>{cls.name}</p>
              </div>

              <div style={{ padding:"14px 18px 16px" }}>
                <p style={{ fontSize:12, color: nextDue ? C.muted : C.subtle, marginBottom:12, minHeight:18 }}>
                  {nextDue
                    ? <><span style={{ fontWeight:600, color:C.amber }}>{nextDue.summary.replace(/\[[^\]]*\]\s*/g,"").slice(0,32)}</span> · {daysUntil(nextDue.date)}</>
                    : "No upcoming assignments"}
                </p>
                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={e=>{e.stopPropagation();setView("tutor");}} style={{
                    flex:1, padding:"8px 0", background:C.primary,
                    border:"none", borderRadius:8,
                    color:"#fff", fontSize:12, fontWeight:700, transition:"background 150ms",
                  }}
                    onMouseEnter={e=>e.currentTarget.style.background=C.primaryHover}
                    onMouseLeave={e=>e.currentTarget.style.background=C.primary}
                  >✦ AI Tutor</button>
                  <button onClick={e=>{e.stopPropagation();setView("materials");}} style={{
                    flex:1, padding:"8px 0", background:"transparent", border:`1px solid ${C.border}`,
                    borderRadius:8, color:C.muted, fontSize:12, fontWeight:500, transition:"border-color 150ms, color 150ms",
                  }}
                    onMouseEnter={e=>{ e.currentTarget.style.borderColor=C.borderLight; e.currentTarget.style.color=C.ink; }}
                    onMouseLeave={e=>{ e.currentTarget.style.borderColor=C.border; e.currentTarget.style.color=C.muted; }}
                  >Materials</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Coming up — NO side-stripe, background-tint rows ── */}
      {upcoming.length > 0 && (
        <>
          <h2 style={{ fontSize:20, fontWeight:800, letterSpacing:"-.4px", marginBottom:16 }}>Coming Up</h2>
          <div style={{ display:"grid", gap:6 }}>
            {upcoming.map((ev,i)=>{
              const cls = classes.find(c=>ev.summary.toLowerCase().includes(c.name.toLowerCase()) || (c.code && ev.summary.toLowerCase().includes(c.code.split(" ")[0].toLowerCase())));
              const diff = ev.date - now;
              const urgency = diff < 1000*60*60*24 ? C.red : diff < 1000*60*60*24*3 ? C.amber : C.accent;
              const urgencyBg = diff < 1000*60*60*24 ? "oklch(0.64 0.20 25 / 0.08)" : diff < 1000*60*60*24*3 ? "oklch(0.80 0.16 75 / 0.08)" : "oklch(0.72 0.19 145 / 0.06)";
              return (
                <div key={i} onClick={()=>cls&&setView("class-"+cls.id)} style={{
                  display:"flex", alignItems:"center", gap:16, padding:"14px 18px",
                  background: i===0 ? urgencyBg : C.card,
                  border:`1px solid ${i===0 ? urgency+"44" : C.border}`,
                  borderRadius:10, cursor:"pointer",
                  transition:"border-color 150ms, background 150ms",
                }}
                  onMouseEnter={e=>{ e.currentTarget.style.borderColor=C.borderLight; e.currentTarget.style.background=C.cardHover; }}
                  onMouseLeave={e=>{ e.currentTarget.style.borderColor = i===0 ? urgency+"44" : C.border; e.currentTarget.style.background = i===0 ? urgencyBg : C.card; }}
                >
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:14, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{ev.summary.replace(/\[[^\]]*\]\s*/g,"")}</p>
                    <p style={{ fontSize:12, color:C.muted, marginTop:3 }}>{cls?.name || "General"} · {formatDate(ev.date)}</p>
                  </div>
                  <span style={{ fontSize:12, fontWeight:700, color:urgency, flexShrink:0, padding:"3px 10px", background:`${urgency}18`, borderRadius:99 }}>{daysUntil(ev.date)}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ── Assignments ───────────────────────────────────────────────
function Assignments({ events, classes }) {
  const [filter, setFilter] = useState("upcoming");
  const now = new Date();

  const filtered = events
    .filter(e => {
      if (filter==="upcoming") return e.date > now;
      if (filter==="overdue") return e.date < now;
      if (filter==="week") { const d=e.date-now; return d>0 && d<1000*60*60*24*7; }
      return true;
    })
    .sort((a,b)=> filter==="overdue" ? b.date-a.date : a.date-b.date);

  return (
    <div className="fade-in" style={{ padding:"36px 40px", maxWidth:900 }}>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:"-.5px" }}>Assignments & Events</h1>
        <p style={{ color:C.muted, fontSize:13, marginTop:6 }}>{events.length} total events pulled from Canvas</p>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:24 }}>
        {[["upcoming","Upcoming"],["week","This Week"],["overdue","Overdue"],["all","All"]].map(([v,l])=>(
          <button key={v} onClick={()=>setFilter(v)} style={{
            padding:"7px 18px",
            background: filter===v ? `linear-gradient(135deg, ${C.accent}30, ${C.accent}15)` : C.card,
            border:`1px solid ${filter===v ? C.accent+"55" : C.border}`,
            borderRadius:99, color:filter===v ? C.primaryHover : C.muted,
            fontSize:12, fontWeight:filter===v ? 700 : 500, cursor:"pointer",
            transition:"all .15s",
          }}>{l}</button>
        ))}
      </div>

      {filtered.length===0
        ? <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:40, textAlign:"center", color:C.subtle }}>
            <div style={{ fontSize:32, marginBottom:10 }}>🎉</div>
            <div style={{ fontWeight:700, fontSize:15 }}>Nothing here!</div>
          </div>
        : filtered.map((ev,i)=>{
          const cls = classes.find(c=>ev.summary.toLowerCase().includes(c.name.toLowerCase()) || (c.code&&ev.summary.toLowerCase().includes(c.code.toLowerCase())));
          const color = cls?.color || C.accent;
          const past = isPast(ev.date);
          const urgency = past ? C.red : (ev.date-now)<1000*60*60*24 ? C.red : (ev.date-now)<1000*60*60*24*3 ? C.amber : C.green;
          return (
            <div key={i} style={{
              display:"flex", alignItems:"center", gap:14, padding:"14px 18px",
              background: C.card,
              border:`1px solid ${C.border}`, borderRadius:10, marginBottom:6,
              opacity: past ? .6 : 1, transition:"border-color 150ms, background 150ms",
            }}
              onMouseEnter={e=>{ e.currentTarget.style.borderColor=C.borderLight; e.currentTarget.style.background=C.cardHover; }}
              onMouseLeave={e=>{ e.currentTarget.style.borderColor=C.border; e.currentTarget.style.background=C.card; }}
            >
              <div style={{ width:32, height:32, borderRadius:8, background:`${color}18`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, flexShrink:0 }}>
                {past ? "✓" : "📌"}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:14, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", textDecoration: past ? "line-through" : "none", color: past ? C.muted : C.ink }}>{ev.summary.replace(/\[[^\]]*\]\s*/g,"")}</div>
                <div style={{ fontSize:12, color:C.subtle, marginTop:2 }}>{formatDate(ev.date)}{ev.location?" · "+ev.location:""}</div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:5, flexShrink:0 }}>
                <span style={{ fontSize:11, fontWeight:700, color:urgency, padding:"2px 9px", background:`${urgency}15`, borderRadius:99 }}>{daysUntil(ev.date)}</span>
                {cls && <span style={{ fontSize:10, fontWeight:600, color:C.muted }}>{cls.code||cls.name}</span>}
              </div>
            </div>
          );
        })
      }
    </div>
  );
}

// ── Class Detail ──────────────────────────────────────────────
function ClassDetail({ cls, events, setView, clsIndex }) {
  const [tab, setTab] = useState("assignments");
  const [noteText, setNoteText] = useState("");
  const now = new Date();
  const clsEvents = events.filter(e=>
    e.summary.toLowerCase().includes(cls.name.toLowerCase()) ||
    (cls.code && e.summary.toLowerCase().includes(cls.code.split(" ")[0].toLowerCase()))
  ).sort((a,b)=>a.date-b.date);
  const upcoming = clsEvents.filter(e=>e.date>now);
  const past = clsEvents.filter(e=>e.date<=now);
  const idx = clsIndex || 0;

  const assignmentTypes = [
    { key:"hw", label:"Homework", icon:"📝" },
    { key:"quiz", label:"Quiz", icon:"❓" },
    { key:"exam", label:"Exam", icon:"📋" },
    { key:"essay", label:"Essay", icon:"✍️" },
    { key:"lab", label:"Lab", icon:"🔬" },
    { key:"other", label:"Other", icon:"📌" },
  ];
  const getType = (summary) => {
    const s = summary.toLowerCase();
    if (s.includes("exam")||s.includes("midterm")||s.includes("final")) return "exam";
    if (s.includes("quiz")) return "quiz";
    if (s.includes("essay")||s.includes("paper")||s.includes("draft")) return "essay";
    if (s.includes("lab")) return "lab";
    if (s.includes("homework")||s.includes("hw")||s.includes("problem set")||s.includes("ps")) return "hw";
    return "other";
  };
  const typeInfo = { exam:{icon:"📋",color:"#F87171"}, quiz:{icon:"❓",color:"#FBBF24"}, essay:{icon:"✍️",color:"#A78BFA"}, hw:{icon:"📝",color:"#38BDF8"}, lab:{icon:"🔬",color:"#34D399"}, other:{icon:"📌",color:"#8A94B8"} };

  return (
    <div className="fade-in" style={{ minHeight:"100vh" }}>
      {/* Hero banner */}
      <div style={{
        background:`linear-gradient(135deg, ${cls.color}dd, ${cls.color}88)`,
        backgroundImage: CARD_PATTERNS[idx % CARD_PATTERNS.length],
        padding:"28px 36px 0", position:"relative",
      }}>
        <button onClick={()=>setView("dashboard")} style={{
          background:"rgba(255,255,255,.15)", border:"1px solid rgba(255,255,255,.2)",
          borderRadius:8, color:"white", fontSize:12, fontWeight:600, cursor:"pointer",
          padding:"6px 12px", marginBottom:20, display:"flex", alignItems:"center", gap:6,
        }}>← Back</button>

        <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", paddingBottom:24 }}>
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:"rgba(255,255,255,.6)", letterSpacing:1.2, textTransform:"uppercase", marginBottom:6 }}>{cls.code}</div>
            <h1 style={{ fontSize:28, fontWeight:800, color:"white", letterSpacing:"-.6px", maxWidth:600, lineHeight:1.15 }}>{cls.name}</h1>
            <div style={{ display:"flex", gap:12, marginTop:10 }}>
              <span style={{ fontSize:12, color:"rgba(255,255,255,.7)", background:"rgba(255,255,255,.15)", padding:"3px 10px", borderRadius:99 }}>{clsEvents.length} total events</span>
              <span style={{ fontSize:12, color:"rgba(255,255,255,.7)", background:"rgba(255,255,255,.15)", padding:"3px 10px", borderRadius:99 }}>⚡ {upcoming.length} upcoming</span>
              {past.length > 0 && <span style={{ fontSize:12, color:"rgba(255,255,255,.7)", background:"rgba(255,255,255,.15)", padding:"3px 10px", borderRadius:99 }}>✓ {past.length} past</span>}
            </div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={()=>setView("tutor")} style={{
              padding:"9px 18px", background:"white", border:"none", borderRadius:10,
              color:cls.color, fontSize:13, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", gap:6,
            }}>✦ Open AI Tutor</button>
            {cls.driveUrl && <a href={cls.driveUrl} target="_blank" rel="noreferrer" style={{
              padding:"9px 18px", background:"rgba(255,255,255,.15)", border:"1px solid rgba(255,255,255,.3)",
              borderRadius:10, color:"white", fontSize:13, fontWeight:600, textDecoration:"none",
            }}>📂 Drive</a>}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:2 }}>
          {[["assignments","Assignments"],["materials","Materials"],["notes","My Notes"]].map(([t,l])=>(
            <button key={t} onClick={()=>setTab(t)} style={{
              padding:"10px 20px", background:"none", border:"none",
              borderBottom:`3px solid ${tab===t?"white":"transparent"}`,
              color: tab===t?"white":"rgba(255,255,255,.55)",
              fontWeight: tab===t?700:400, fontSize:13, cursor:"pointer",
            }}>{l}</button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding:"28px 36px", maxWidth:900 }}>
        {tab==="assignments" && (
          <div>
            {/* Summary chips */}
            <div style={{ display:"flex", gap:8, marginBottom:24, flexWrap:"wrap" }}>
              {Object.entries(typeInfo).map(([key,info])=>{
                const count = clsEvents.filter(e=>getType(e.summary)===key).length;
                if (!count) return null;
                return (
                  <div key={key} style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px", background:info.color+"18", border:`1px solid ${info.color}33`, borderRadius:99 }}>
                    <span style={{ fontSize:13 }}>{info.icon}</span>
                    <span style={{ fontSize:12, color:info.color, fontWeight:600 }}>{count} {key}</span>
                  </div>
                );
              })}
            </div>

            {upcoming.length > 0 && (
              <>
                <div style={{ fontSize:11, fontWeight:700, color:C.subtle, letterSpacing:1.2, textTransform:"uppercase", marginBottom:12 }}>Upcoming</div>
                {upcoming.map((ev,i)=>{
                  const diff = ev.date-now;
                  const urgency = diff<1000*60*60*24?C.red:diff<1000*60*60*24*3?C.amber:C.green;
                  const type = getType(ev.summary);
                  const ti = typeInfo[type];
                  return (
                    <div key={i} style={{
                      display:"flex", alignItems:"center", gap:14, padding:"16px 20px",
                      background:C.card, border:`1px solid ${C.border}`, borderRadius:14, marginBottom:10,
                      transition:"border-color .15s, transform .15s",
                    }}
                      onMouseEnter={e=>{e.currentTarget.style.borderColor=urgency+"66";e.currentTarget.style.transform="translateX(4px)";}}
                      onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.transform="translateX(0)";}}
                    >
                      <div style={{ width:40, height:40, borderRadius:12, background:ti.color+"18", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>{ti.icon}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:14, fontWeight:700 }}>{ev.summary.replace(/\[[^\]]*\]\s*/g,"")}</div>
                        <div style={{ fontSize:12, color:C.subtle, marginTop:3 }}>{formatDate(ev.date)}</div>
                        {ev.description && <div style={{ fontSize:12, color:C.muted, marginTop:3 }}>{ev.description.slice(0,80)}</div>}
                      </div>
                      <div style={{ textAlign:"right", flexShrink:0 }}>
                        <div style={{ fontSize:12, fontWeight:800, color:urgency, padding:"4px 10px", background:urgency+"18", borderRadius:99 }}>{daysUntil(ev.date)}</div>
                        <div style={{ fontSize:10, color:ti.color, marginTop:4, fontWeight:600 }}>{type.toUpperCase()}</div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {past.length > 0 && (
              <>
                <div style={{ fontSize:11, fontWeight:700, color:C.subtle, letterSpacing:1.2, textTransform:"uppercase", marginTop:24, marginBottom:12 }}>Past</div>
                {past.slice().reverse().map((ev,i)=>{
                  const type = getType(ev.summary);
                  const ti = typeInfo[type];
                  return (
                    <div key={i} style={{ display:"flex", alignItems:"center", gap:14, padding:"13px 20px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12, marginBottom:8, opacity:.55 }}>
                      <div style={{ width:34, height:34, borderRadius:10, background:ti.color+"18", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>{ti.icon}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:13, fontWeight:500, textDecoration:"line-through", color:C.muted }}>{ev.summary.replace(/\[[^\]]*\]\s*/g,"")}</div>
                        <div style={{ fontSize:11, color:C.subtle }}>{formatDate(ev.date)}</div>
                      </div>
                      <span style={{ fontSize:11, color:C.subtle }}>Completed</span>
                    </div>
                  );
                })}
              </>
            )}

            {clsEvents.length === 0 && (
              <div style={{ textAlign:"center", padding:"48px 20px", color:C.subtle }}>
                <div style={{ fontSize:48, marginBottom:16 }}>📭</div>
                <div style={{ fontSize:16, fontWeight:600, marginBottom:6 }}>No assignments found</div>
                <div style={{ fontSize:13 }}>Add your assignments manually or connect Canvas when your professors sync them.</div>
              </div>
            )}
          </div>
        )}

        {tab==="materials" && (
          <div>
            <div style={{ border:`2px dashed ${C.border}`, borderRadius:16, padding:"32px 20px", textAlign:"center", marginBottom:16, cursor:"pointer", transition:"all .15s" }}
              onMouseEnter={e=>{e.currentTarget.style.borderColor=cls.color;e.currentTarget.style.background=cls.color+"0D";}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background="transparent";}}
            >
              <div style={{ fontSize:36, marginBottom:10 }}>⬆</div>
              <div style={{ fontWeight:700, fontSize:15 }}>Drop files here to upload</div>
              <div style={{ fontSize:13, color:C.subtle, marginTop:4 }}>PDFs, slides, audio, articles — the AI Tutor learns from everything</div>
            </div>
            {cls.driveUrl && (
              <a href={cls.driveUrl} target="_blank" rel="noreferrer" style={{
                display:"flex", alignItems:"center", gap:12, padding:"14px 18px",
                background:"#34A85318", border:"1px solid #34A85344", borderRadius:12, textDecoration:"none",
              }}>
                <span style={{ fontSize:22 }}>📂</span>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, fontSize:13, color:C.ink }}>Open Google Drive Folder</div>
                  <div style={{ fontSize:12, color:C.subtle, marginTop:1 }}>All materials for {cls.name}</div>
                </div>
                <span style={{ fontSize:12, color:"#34A853", fontWeight:600 }}>Open ↗</span>
              </a>
            )}
          </div>
        )}

        {tab==="notes" && (
          <div>
            <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>
              <div style={{ padding:"12px 18px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:13, fontWeight:600 }}>My Notes — {cls.name}</span>
                <button style={{ fontSize:11, padding:"5px 12px", background:cls.color+"22", border:`1px solid ${cls.color}44`, borderRadius:7, color:cls.color, cursor:"pointer", fontWeight:600 }}>Save to Notion</button>
              </div>
              <textarea value={noteText} onChange={e=>setNoteText(e.target.value)} placeholder={`Start typing your notes for ${cls.name}...\n\nTip: Hit "Save to Notion" to add these to your Knowledge Base.`} style={{
                width:"100%", minHeight:280, background:"none", border:"none", color:C.ink,
                fontSize:14, lineHeight:1.8, outline:"none", resize:"vertical", fontFamily:"inherit", padding:"20px",
              }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Materials ─────────────────────────────────────────────────
function Materials({ classes }) {
  return (
    <div className="fade-in" style={{ padding:32, maxWidth:900 }}>
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:22, fontWeight:700 }}>Materials Library</h1>
        <p style={{ color:C.muted, fontSize:13, marginTop:4 }}>
          Each course has its own Google Drive folder. Drop files in Drive and they'll be ready for the AI Tutor.
        </p>
      </div>

      {/* Master Drive folder */}
      <a href="https://drive.google.com/drive/folders/1dkgYTuajDUhT8mKaPDLsYJHoepiQ7RX-" target="_blank" rel="noreferrer" style={{
        display:"flex", alignItems:"center", gap:12, padding:"14px 18px",
        background:"#34A85322", border:"1px solid #34A85344", borderRadius:12,
        textDecoration:"none", marginBottom:20,
      }}>
        <span style={{ fontSize:22 }}>📂</span>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:600, fontSize:14, color:C.ink }}>StudyOS — Master Folder</div>
          <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>All course folders live here · google.com/drive</div>
        </div>
        <span style={{ fontSize:12, color:"#34A853", fontWeight:600 }}>Open Drive ↗</span>
      </a>

      {/* Per-class folders */}
      <div style={{ display:"grid", gap:12 }}>
        {classes.map(cls => (
          <div key={cls.id} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:20 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ width:10, height:10, borderRadius:"50%", background:cls.color, flexShrink:0 }} />
                <div>
                  <div style={{ fontWeight:600, fontSize:14 }}>{cls.name}</div>
                  <div style={{ fontSize:11, color:C.subtle }}>{cls.code}</div>
                </div>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <a href={cls.driveUrl} target="_blank" rel="noreferrer" style={{
                  padding:"6px 14px", background:"#34A85322", border:"1px solid #34A85344",
                  borderRadius:8, color:"#34A853", fontSize:12, fontWeight:600,
                  textDecoration:"none", display:"flex", alignItems:"center", gap:5,
                }}>
                  📂 Open in Drive
                </a>
                <button style={{
                  padding:"6px 14px", background:cls.color+"22", border:`1px solid ${cls.color}44`,
                  borderRadius:8, color:cls.color, fontSize:12, fontWeight:600, cursor:"pointer",
                }}>
                  + Upload
                </button>
              </div>
            </div>
            <div style={{ fontSize:12, color:C.subtle, padding:"10px 12px", background:C.surface, borderRadius:8 }}>
              Drop lecture notes, slides, PDFs, or audio into this folder on Google Drive — the AI Tutor will use them to help you study.
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── AI Tutor ──────────────────────────────────────────────────
function AITutor({ classes, events }) {
  const [selectedClass, setSelectedClass] = useState(classes[0]?.id || "");
  const [messages, setMessages] = useState([{
    role:"assistant",
    content:`Hi Marcus! I'm your AI Tutor, connected to your real Canvas calendar.\n\nI can see your courses and upcoming assignments. Select a course above, then ask me anything:\n• "What's due soon for this class?"\n• "Quiz me on the material"\n• "Help me understand [topic]"\n• "How should I prioritize my assignments this week?"\n\nWhat would you like to work on?`
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("chat");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // null | 'saved' | 'error'
  const bottomRef = useRef();

  const NOTION_DB = "9a396d09-a17e-4812-92c1-646ebe456853";
  const NOTION_PAGE_URL = "https://app.notion.com/p/38032a83b6c08146ad01d4ae182a5db4";

  const saveToNotion = async () => {
    if (messages.length < 2 || saving) return;
    setSaving(true);
    setSaveStatus(null);
    try {
      // Ask Claude to summarize the conversation into structured notes
      const summaryRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: "You are a study assistant. Given a tutoring conversation, extract a structured summary. Respond ONLY with valid JSON in this exact format, no markdown: {\"title\": \"short topic title\", \"keyConcepts\": \"bullet points of key concepts learned\", \"connections\": \"any connections to other subjects or real-world applications\", \"confidence\": \"Needs Review or Getting There or Solid\"}",
          messages: [{
            role: "user",
            content: `Summarize this study session for ${cls?.name}:\n\n${messages.slice(-10).map(m=>`${m.role}: ${m.content}`).join("\n\n")}`
          }]
        })
      });
      const summaryData = await summaryRes.json();
      const raw = summaryData.content?.find(b=>b.type==="text")?.text || "{}";
      const summary = JSON.parse(raw.replace(/```json|```/g,"").trim());

      // Save to Notion via MCP (using the Anthropic API with Notion MCP)
      const notionRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: "You are a helper that saves study notes to Notion. Use the notion tool to create a page in the Study Summaries database.",
          messages: [{
            role: "user",
            content: `Create a page in the Notion database with data_source_id "${NOTION_DB}" with these properties:
- Title: "${summary.title || "Study Session — " + cls?.name}"
- Course: "${cls?.name}"
- Topic: "${summary.title || ""}"
- Key Concepts: "${summary.keyConcepts || ""}"
- Connections: "${summary.connections || ""}"
- Confidence: "${summary.confidence || "Getting There"}"
- Source: "AI Tutor Session"
- Date: "${new Date().toISOString().split("T")[0]}"
Content: ${summary.keyConcepts || ""}`
          }],
          mcp_servers: [{ type: "url", url: "https://mcp.notion.com/mcp", name: "notion-mcp" }]
        })
      });
      setSaveStatus("saved");
      setTimeout(()=>setSaveStatus(null), 4000);
    } catch {
      setSaveStatus("error");
      setTimeout(()=>setSaveStatus(null), 3000);
    }
    setSaving(false);
  };

  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:"smooth"}); }, [messages, loading]);

  const cls = classes.find(c=>c.id===selectedClass);
  const clsEvents = cls ? events.filter(e=>
    e.summary.toLowerCase().includes(cls.name.toLowerCase()) ||
    (cls.code && e.summary.toLowerCase().includes(cls.code.toLowerCase()))
  ).sort((a,b)=>a.date-b.date) : [];
  const upcoming = clsEvents.filter(e=>e.date>new Date()).slice(0,10);

  const buildSystem = () => {
    const upcomingStr = upcoming.map(e=>`- ${e.summary.replace(/\[[^\]]*\]\s*/g,"")} (${formatDate(e.date)})`).join("\n") || "None found";
    return `You are an expert AI Tutor for Marcus, a college student at Indiana University.

CURRENT COURSE: ${cls?.name || "General"} ${cls?.code ? `(${cls.code})` : ""}

UPCOMING ASSIGNMENTS/EVENTS FOR THIS COURSE (from Canvas):
${upcomingStr}

ALL COURSES THIS SEMESTER:
${classes.map(c=>`- ${c.name}${c.code?" ("+c.code+")":""}`).join("\n")}

YOUR ROLE:
- Help Marcus understand and study the material for this course
- Reference actual upcoming assignments and due dates from Canvas
- Create quizzes, practice problems, summaries, or study plans
- Help prioritize work based on real due dates
- Be encouraging, specific, and educational

MODE: ${mode==="quiz"?"QUIZ — test Marcus's knowledge with questions and answers":mode==="summary"?"SUMMARY — provide organized, concise summaries":mode==="plan"?"STUDY PLAN — create a structured study schedule based on due dates":"CHAT — conversational tutoring"}

Be specific about due dates when relevant. Always be helpful and encourage consistent studying.`;
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput("");
    setMessages(p=>[...p,{role:"user",content:msg}]);
    setLoading(true);
    try {
      const history = messages.map(m=>({role:m.role,content:m.content}));
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:1000, system:buildSystem(), messages:[...history,{role:"user",content:msg}] })
      });
      const data = await res.json();
      const text = data.content?.find(b=>b.type==="text")?.text || "Sorry, couldn't generate a response.";
      setMessages(p=>[...p,{role:"assistant",content:text}]);
    } catch {
      setMessages(p=>[...p,{role:"assistant",content:"Connection error — please try again."}]);
    }
    setLoading(false);
  };

  return (
    <div className="fade-in" style={{ display:"flex", flexDirection:"column", height:"100vh" }}>
      <div style={{
        padding:"20px 28px 16px", borderBottom:`1px solid ${C.border}`,
        background:`linear-gradient(180deg, ${C.surface}, ${C.bg})`,
      }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{
              width:36, height:36,
              background:`linear-gradient(135deg, ${C.accent}, ${C.accent})`,
              borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:17, boxShadow:`0 4px 16px ${"oklch(0.58 0.148 262 / 0.3)"}`,
            }}>✦</div>
            <div>
              <div style={{ fontWeight:800, fontSize:16, letterSpacing:"-.3px" }}>AI Tutor</div>
              <div style={{ fontSize:11, color:C.green, display:"flex", alignItems:"center", gap:4 }}>
                <span style={{ width:5, height:5, borderRadius:"50%", background:C.green, display:"inline-block" }} />
                Canvas-connected · {events.length} events loaded
              </div>
            </div>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {/* Save to Notion */}
            <button onClick={saveToNotion} disabled={saving || messages.length < 2} style={{
              display:"flex", alignItems:"center", gap:6, padding:"6px 14px",
              background: saveStatus==="saved" ? C.green+"22" : saveStatus==="error" ? C.red+"22" : "#E8E0FF22",
              border:`1px solid ${saveStatus==="saved" ? C.green+"66" : saveStatus==="error" ? C.red+"66" : "#A78BFA66"}`,
              borderRadius:8, color: saveStatus==="saved" ? C.green : saveStatus==="error" ? C.red : "#A78BFA",
              fontSize:12, fontWeight:600, cursor: messages.length >= 2 && !saving ? "pointer" : "not-allowed",
              opacity: messages.length < 2 ? .4 : 1, transition:"all .2s",
            }}>
              {saving ? <Spinner size={12}/> : saveStatus==="saved" ? "✓" : "N"}
              {saving ? "Saving..." : saveStatus==="saved" ? "Saved to Notion!" : saveStatus==="error" ? "Error — retry" : "Save to Notion"}
            </button>
            {/* Notion link */}
            <a href="https://app.notion.com/p/38032a83b6c08146ad01d4ae182a5db4" target="_blank" rel="noreferrer" style={{
              padding:"6px 10px", background:"transparent", border:`1px solid ${C.border}`,
              borderRadius:8, color:C.subtle, fontSize:11, textDecoration:"none",
            }}>Open KB ↗</a>
          </div>
          <div style={{ display:"flex", gap:6 }}>
            {[["chat","💬 Chat"],["quiz","🧠 Quiz"],["summary","📋 Summary"],["plan","📅 Study Plan"]].map(([m,l])=>(
              <button key={m} onClick={()=>setMode(m)} style={{
                padding:"5px 11px", background:mode===m?C.accent+"22":"transparent",
                border:`1px solid ${mode===m?C.accent+"66":C.border}`,
                borderRadius:99, color:mode===m?C.accent:C.muted, fontSize:11, fontWeight:600, cursor:"pointer",
              }}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {classes.map(c=>(
            <button key={c.id} onClick={()=>{ setSelectedClass(c.id); setMessages([{role:"assistant",content:`Switched to ${c.name}. I can see ${events.filter(e=>e.summary.toLowerCase().includes(c.name.toLowerCase())).length} Canvas events for this course. What would you like to study?`}]); }} style={{
              padding:"4px 11px", background:selectedClass===c.id?c.color+"22":"transparent",
              border:`1px solid ${selectedClass===c.id?c.color+"66":C.border}`,
              borderRadius:99, color:selectedClass===c.id?c.color:C.muted, fontSize:11, fontWeight:600, cursor:"pointer",
            }}>{c.code||c.name}</button>
          ))}
        </div>
      </div>

      <div style={{ flex:1, overflowY:"auto", padding:"24px 32px" }}>
        {messages.map((msg,i)=>(
          <div key={i} style={{ display:"flex", gap:12, marginBottom:20, justifyContent:msg.role==="user"?"flex-end":"flex-start" }}>
            {msg.role==="assistant" && (
              <div style={{
                width:30, height:30, borderRadius:9,
                background:`linear-gradient(135deg, ${C.accent}, ${C.accent})`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:14, flexShrink:0, marginTop:2,
                boxShadow:`0 4px 12px ${"oklch(0.58 0.148 262 / 0.3)"}`,
              }}>✦</div>
            )}
            <div style={{
              maxWidth:"72%", padding:"13px 17px",
              background: msg.role==="user"
                ? `linear-gradient(135deg, ${C.accent}, ${C.primary})`
                : `linear-gradient(135deg, ${C.card}, ${C.cardHover})`,
              border:`1px solid ${msg.role==="user" ? C.accent+"55" : C.border}`,
              borderRadius: msg.role==="user" ? "16px 16px 4px 16px" : "4px 16px 16px 16px",
              fontSize:14, lineHeight:1.7, whiteSpace:"pre-wrap",
              boxShadow: msg.role==="user" ? `0 4px 20px ${"oklch(0.58 0.148 262 / 0.3)"}` : "none",
            }}>{msg.content}</div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", gap:12, marginBottom:20 }}>
            <div style={{
              width:30, height:30, borderRadius:9,
              background:`linear-gradient(135deg, ${C.accent}, ${C.accent})`,
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:14,
              boxShadow:`0 4px 12px ${"oklch(0.58 0.148 262 / 0.3)"}`,
            }}>✦</div>
            <div style={{
              padding:"14px 20px",
              background:`linear-gradient(135deg, ${C.card}, ${C.cardHover})`,
              border:`1px solid ${C.border}`, borderRadius:"4px 16px 16px 16px",
              display:"flex", gap:5, alignItems:"center",
            }}>
              {[0,1,2].map(i=><span key={i} className="thinking-dot" style={{ width:7, height:7, borderRadius:"50%", background:C.accent, display:"inline-block" }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ padding:"14px 32px 22px", borderTop:`1px solid ${C.border}` }}>
        <div style={{
          display:"flex", gap:10, alignItems:"flex-end",
          background:`linear-gradient(135deg, ${C.card}, ${C.cardHover})`,
          border:`1px solid ${C.border}`, borderRadius:16, padding:"12px 16px",
          transition:"border-color .2s",
        }}
          onFocus={()=>{}} // handled per-element
        >
          <textarea value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();} }}
            placeholder={`Ask about ${cls?.name||"your courses"}...`}
            style={{ flex:1, background:"none", border:"none", color:C.ink, fontSize:14, outline:"none", resize:"none", minHeight:22, maxHeight:120, lineHeight:1.5, fontFamily:"inherit" }}
            rows={1}
          />
          <button onClick={send} disabled={!input.trim()||loading} style={{
            width:36, height:36, borderRadius:10,
            background: input.trim()&&!loading ? `linear-gradient(135deg, ${C.accent}, ${C.accent})` : C.border,
            border:"none", color:"white", fontSize:16, cursor:input.trim()&&!loading?"pointer":"default",
            display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0,
            boxShadow: input.trim()&&!loading ? `0 4px 16px ${"oklch(0.58 0.148 262 / 0.3)"}` : "none",
            transition:"all .2s",
          }}>
            {loading?<Spinner size={14}/>:"↑"}
          </button>
        </div>
        <div style={{ fontSize:11, color:C.subtle, marginTop:8, textAlign:"center", letterSpacing:.3 }}>Enter to send · Shift+Enter for new line</div>
      </div>
    </div>
  );
}

// ── Planner ───────────────────────────────────────────────────
function Planner({ events, classes }) {
  const today = new Date();
  today.setHours(0,0,0,0);
  const days = Array.from({length:7},(_,i)=>{ const d=new Date(today); d.setDate(d.getDate()+i); return d; });

  return (
    <div className="fade-in" style={{ padding:"36px 40px", maxWidth:1000 }}>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:"-.5px" }}>Weekly Planner</h1>
        <p style={{ color:C.muted, fontSize:13, marginTop:6 }}>
          {days[0].toLocaleDateString("en-US",{month:"long",day:"numeric"})} – {days[6].toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})}
        </p>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:10 }}>
        {days.map((day,i)=>{
          const isToday = i===0;
          const dayEvents = events.filter(e=>{
            const ed=new Date(e.date); ed.setHours(0,0,0,0);
            return ed.getTime()===day.getTime();
          });
          return (
            <div key={i} style={{
              background: isToday
                ? `linear-gradient(135deg, ${C.accent}18, ${C.accent}0A)`
                : `linear-gradient(135deg, ${C.card}, ${C.cardHover})`,
              border:`1px solid ${isToday ? C.accent+"55" : C.border}`,
              borderRadius:16, padding:12, minHeight:140,
              boxShadow: isToday ? `0 0 24px ${"oklch(0.58 0.148 262 / 0.3)"}` : "none",
            }}>
              <div style={{ fontSize:10, fontWeight:800, color:isToday?C.primaryHover:C.subtle, marginBottom:10, letterSpacing:.5 }}>
                {day.toLocaleDateString("en-US",{weekday:"short"}).toUpperCase()} {day.getDate()}
              </div>
              {dayEvents.map((ev,j)=>{
                const cls=classes.find(c=>ev.summary.toLowerCase().includes(c.name.toLowerCase()));
                const color=cls?.color||C.accent;
                return (
                  <div key={j} style={{
                    padding:"5px 8px", background:`${color}18`,
                    border:`1px solid ${color}33`, borderRadius:8, marginBottom:5,
                    borderLeft:`3px solid ${color}`,
                  }}>
                    <div style={{ fontSize:10, fontWeight:600, lineHeight:1.4, color:C.ink }}>{ev.summary.replace(/\[[^\]]*\]\s*/g,"").slice(0,24)}{ev.summary.length>24?"…":""}</div>
                  </div>
                );
              })}
              {dayEvents.length===0 && <div style={{ fontSize:11, color:C.subtle, fontStyle:"italic" }}>Free</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────
const DEMO_EVENTS = [
  { uid:"d1", summary:"[ACCT] Homework 3 Due", description:"Chapter 4 exercises", location:"", date:new Date(Date.now()+1000*60*60*24*1) },
  { uid:"d2", summary:"[COG] Research Paper Draft", description:"5-page draft on memory models", location:"", date:new Date(Date.now()+1000*60*60*24*3) },
  { uid:"d3", summary:"[MATH] Problem Set 6", description:"Sections 7.1–7.3", location:"", date:new Date(Date.now()+1000*60*60*24*4) },
  { uid:"d4", summary:"[ECON] Quiz 4 — Supply & Demand", description:"Online quiz on Canvas", location:"", date:new Date(Date.now()+1000*60*60*24*5) },
  { uid:"d5", summary:"[PRW] Essay 2 Final Draft", description:"Argumentative essay, 1200 words", location:"", date:new Date(Date.now()+1000*60*60*24*7) },
  { uid:"d6", summary:"[ACCT] Midterm Exam", description:"Covers chapters 1–5", location:"", date:new Date(Date.now()+1000*60*60*24*10) },
  { uid:"d7", summary:"[COG] Weekly Reading Response", description:"Respond to Kahneman reading", location:"", date:new Date(Date.now()+1000*60*60*24*2) },
  { uid:"d8", summary:"[MATH] Midterm Review Session", description:"Optional review — BH 305", location:"", date:new Date(Date.now()+1000*60*60*24*6) },
];
const DEMO_CLASSES = [
  {
    id:"c1", name:"Accounting for Non-Business Majors", code:"ACCT 12519",
    color:"#5B7FFF", eventCount:2,
    driveId:"12j9YQeiOTBZw1QENUI9rZ-osML2jIF3u",
    driveUrl:"https://drive.google.com/drive/folders/12j9YQeiOTBZw1QENUI9rZ-osML2jIF3u",
  },
  {
    id:"c2", name:"Cognitive Psychology", code:"COG 9218",
    color:"#A78BFA", eventCount:2,
    driveId:"1mt7uJKIyDTr412kos3q-dK9cbJBayTZB",
    driveUrl:"https://drive.google.com/drive/folders/1mt7uJKIyDTr412kos3q-dK9cbJBayTZB",
  },
  {
    id:"c3", name:"Finite Mathematics", code:"MATH 10728",
    color:"#34D399", eventCount:2,
    driveId:"1-ujgGyo4CgECw55qlaxEYqVTsNAtrDUe",
    driveUrl:"https://drive.google.com/drive/folders/1-ujgGyo4CgECw55qlaxEYqVTsNAtrDUe",
  },
  {
    id:"c4", name:"Fundamentals of Economics I", code:"ECON 8286",
    color:"#FBBF24", eventCount:1,
    driveId:"1Ti0Osv8tWBAd33Fpwk9vEZyqVNyAx1fV",
    driveUrl:"https://drive.google.com/drive/folders/1Ti0Osv8tWBAd33Fpwk9vEZyqVNyAx1fV",
  },
  {
    id:"c5", name:"Projects in Reading & Writing", code:"PRW 29320",
    color:"#F87171", eventCount:1,
    driveId:"1ObJSPHiujpjh9_fryQ2euDd2rfDoIe02",
    driveUrl:"https://drive.google.com/drive/folders/1ObJSPHiujpjh9_fryQ2euDd2rfDoIe02",
  },
];

export default function App() {
  const [setup, setSetup] = useState(true);
  const [events, setEvents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [view, setView] = useState("dashboard");

  const handleImport = (rawEvents, url) => {
    if (url === "demo") {
      setEvents(DEMO_EVENTS);
      setClasses(DEMO_CLASSES);
    } else {
      // Build class list from events
      const courseMap = {};
      rawEvents.forEach(ev => {
        const bracket = ev.summary.match(/\[([^\]]+)\]/);
        const key = bracket ? bracket[1] : "General";
        if (!courseMap[key]) courseMap[key] = { name:key, code:"", events:[] };
        courseMap[key].events.push(ev);
      });
      const cls = Object.entries(courseMap).map(([name,data],i)=>({
        id:"c"+i, name, code:name, color:CLASS_COLORS[i%CLASS_COLORS.length], eventCount:data.events.length
      }));
      setClasses(cls);
      setEvents(rawEvents);
    }
    setSetup(false);
  };

  if (setup) return <><style>{STYLES}</style><CanvasSetup onImport={handleImport} /></>;

  const renderView = () => {
    if (view==="dashboard") return <Dashboard classes={classes} events={events} setView={setView}/>;
    if (view==="assignments") return <Assignments events={events} classes={classes}/>;
    if (view==="materials") return <Materials classes={classes}/>;
    if (view==="tutor") return <AITutor classes={classes} events={events}/>;
    if (view==="planner") return <Planner events={events} classes={classes}/>;
    if (view.startsWith("class-")) {
      const cls=classes.find(c=>"class-"+c.id===view);
      const clsIndex=classes.findIndex(c=>"class-"+c.id===view);
      return cls?<ClassDetail cls={cls} events={events} setView={setView} clsIndex={clsIndex}/>:null;
    }
  };

  return (
    <>
      <style>{STYLES}</style>
      <div style={{ display:"flex", minHeight:"100vh" }}>
        <Sidebar view={view} setView={setView} classes={classes} onReset={()=>setSetup(true)}/>
        <main style={{ flex:1, overflowY:view==="tutor"?"hidden":"auto", display:"flex", flexDirection:"column" }}>
          {renderView()}
        </main>
      </div>
    </>
  );
}
