import { useState } from "react";
import { C } from "./theme";
import { supabase } from "./lib/supabase";

// Sign-in screen. Two paths: a one-tap Google sign-in, and email magic-link
// (no passwords to manage). On success Supabase fires onAuthStateChange in App.
export default function Auth() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  const sendMagicLink = async () => {
    if (!email.trim()) return;
    setStatus("sending");
    setError("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setError(error.message);
      setStatus("error");
    } else {
      setStatus("sent");
    }
  };

  const signInWithGoogle = async () => {
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, padding: 24 }}>
      <div className="fade-in" style={{ width: "100%", maxWidth: 380 }}>
        {/* Wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#fff" }}>✦</div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-.5px" }}>StudyOS</div>
            <div style={{ fontSize: 13, color: C.muted }}>Your classes, organized.</div>
          </div>
        </div>

        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.4px", marginBottom: 6 }}>Sign in</h1>
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
            Sign in to sync your courses and assignments across every device.
          </p>

          {status === "sent" ? (
            <div style={{ padding: "16px 18px", background: C.accentSoft, border: `1px solid ${C.accent}`, borderRadius: 10, fontSize: 14, color: C.ink }}>
              ✉️ Check your inbox — we sent a sign-in link to <strong>{email}</strong>.
            </div>
          ) : (
            <>
              <button onClick={signInWithGoogle} style={{
                width: "100%", padding: "11px", background: C.ink, color: C.bg, border: "none",
                borderRadius: 10, fontSize: 14, fontWeight: 700, marginBottom: 14,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              }}>
                <span style={{ fontWeight: 800 }}>G</span> Continue with Google
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 14px" }}>
                <div style={{ flex: 1, height: 1, background: C.border }} />
                <span style={{ fontSize: 11, color: C.subtle }}>or</span>
                <div style={{ flex: 1, height: 1, background: C.border }} />
              </div>

              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") sendMagicLink(); }}
                placeholder="you@school.edu"
                type="email"
                style={{
                  width: "100%", padding: "11px 14px", background: C.surface,
                  border: `1px solid ${C.border}`, borderRadius: 10, color: C.ink,
                  fontSize: 14, outline: "none", marginBottom: 12,
                }}
              />
              <button onClick={sendMagicLink} disabled={!email.trim() || status === "sending"} style={{
                width: "100%", padding: "11px", background: C.primary, color: "#fff", border: "none",
                borderRadius: 10, fontSize: 14, fontWeight: 700,
                opacity: !email.trim() || status === "sending" ? 0.6 : 1,
              }}>
                {status === "sending" ? "Sending…" : "Email me a sign-in link"}
              </button>
            </>
          )}

          {error && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>⚠ {error}</div>}
        </div>

        <p style={{ fontSize: 11, color: C.subtle, textAlign: "center", marginTop: 16, lineHeight: 1.6 }}>
          We only store what you import. Your data is private to your account and never shared.
        </p>
      </div>
    </div>
  );
}
