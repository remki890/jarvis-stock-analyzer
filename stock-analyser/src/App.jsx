import { useState, useEffect } from "react";

const SYSTEM_PROMPT = `You are JARVIS, an elite financial intelligence analyst. When given a stock ticker, search for the latest news and return ONLY a valid JSON object with no markdown, no explanation, just raw JSON.

Format:
{
  "ticker": "SYMBOL",
  "company": "Full name",
  "price_context": "Brief recent price action note",
  "signal": "BUY or SELL or HOLD",
  "confidence": <integer 0-100, calculated from evidence strength: strong consensus=80-95, mixed=50-70, uncertain=30-50, never default to 78>,
  "summary": "2-3 sentence analysis",
  "headlines": [
    {
      "title": "Actual headline",
      "sentiment": "bullish or bearish or neutral",
      "impact": "high or medium or low",
      "detail": "2-3 sentences on why this matters for price"
    }
  ],
  "catalysts": {
    "bullish": ["reason 1", "reason 2", "reason 3"],
    "bearish": ["reason 1", "reason 2", "reason 3"]
  },
  "verdict": "One direct actionable sentence for a trader"
}

Rules: Include 4-6 real headlines. Calculate confidence honestly. No markdown. No text outside JSON.`;

const SIG = {
  BUY:  { color: "#00ff88", bg: "rgba(0,255,136,0.08)", border: "rgba(0,255,136,0.35)", glow: "0 0 24px rgba(0,255,136,0.25)" },
  SELL: { color: "#ff4466", bg: "rgba(255,68,102,0.08)", border: "rgba(255,68,102,0.35)", glow: "0 0 24px rgba(255,68,102,0.25)" },
  HOLD: { color: "#ffaa00", bg: "rgba(255,170,0,0.08)",  border: "rgba(255,170,0,0.35)",  glow: "0 0 24px rgba(255,170,0,0.25)"  },
};
const SENT = { bullish: "#00ff88", bearish: "#ff4466", neutral: "#ffaa00" };
const IMP  = { high: "#ff4466", medium: "#ffaa00", low: "#556677" };

async function fetchAnalysis(ticker) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === "your_api_key_here") throw new Error("API key not set in .env file");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: `Analyse ticker: ${ticker.toUpperCase()}. Search for latest news, geopolitical factors, earnings, analyst ratings and macro trends. Return only the JSON.` }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
  const clean = text.replace(/```json|```/gi, "").trim();
  const s = clean.indexOf("{"), e = clean.lastIndexOf("}");
  if (s === -1 || e === -1) throw new Error("No JSON in response");
  try {
    return JSON.parse(clean.slice(s, e + 1));
  } catch {
    return JSON.parse(clean.slice(s, e + 1).replace(/[\u0000-\u001F]+/g, " ").replace(/,\s*([}\]])/g, "$1"));
  }
}

export default function App() {
  const [ticker, setTicker]   = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData]       = useState(null);
  const [error, setError]     = useState(null);
  const [expanded, setExpanded] = useState({});
  const [history, setHistory] = useState([]);
  const [dots, setDots]       = useState(0);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setDots(d => (d + 1) % 4), 400);
    return () => clearInterval(t);
  }, [loading]);

  const analyse = async () => {
    const t = ticker.trim().toUpperCase();
    if (!t || loading) return;
    setLoading(true); setError(null); setData(null); setExpanded({});
    try {
      const result = await fetchAnalysis(t);
      setData(result);
      setHistory(h => [t, ...h.filter(x => x !== t)].slice(0, 6));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const sig = data?.signal ? SIG[data.signal] : null;

  return (
    <div style={{ minHeight: "100vh", background: "#04080c", color: "#b8ccd8", fontFamily: "'Courier New', monospace", position: "relative", overflowX: "hidden" }}>

      {/* Grid */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "linear-gradient(rgba(0,160,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(0,160,255,0.025) 1px,transparent 1px)", backgroundSize: "44px 44px", pointerEvents: "none" }} />

      {/* Corner brackets */}
      {[["top","left"],["top","right"],["bottom","left"],["bottom","right"]].map(([v,h]) => (
        <div key={v+h} style={{ position:"fixed", [v]:14, [h]:14, width:36, height:36, borderTop: v==="top"?"1px solid rgba(0,160,255,0.25)":"none", borderBottom: v==="bottom"?"1px solid rgba(0,160,255,0.25)":"none", borderLeft: h==="left"?"1px solid rgba(0,160,255,0.25)":"none", borderRight: h==="right"?"1px solid rgba(0,160,255,0.25)":"none", pointerEvents:"none" }} />
      ))}

      <div style={{ position: "relative", maxWidth: 780, margin: "0 auto", padding: "48px 20px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 44 }}>
          <div style={{ fontSize: 10, letterSpacing: 8, color: "rgba(0,160,255,0.4)", marginBottom: 10 }}>FINANCIAL INTELLIGENCE SYSTEM</div>
          <div style={{ fontSize: 44, fontWeight: 900, letterSpacing: 14, color: "#fff", textShadow: "0 0 40px rgba(0,160,255,0.5)" }}>J.A.R.V.I.S</div>
          <div style={{ fontSize: 10, letterSpacing: 5, color: "rgba(0,160,255,0.35)", marginTop: 8 }}>STOCK ANALYSER · PHASE 01</div>
          <div style={{ width: 100, height: 1, background: "linear-gradient(90deg,transparent,rgba(0,160,255,0.4),transparent)", margin: "18px auto 0" }} />
        </div>

        {/* Input */}
        <div style={{ background: "rgba(0,160,255,0.03)", border: "1px solid rgba(0,160,255,0.12)", borderRadius: 3, padding: "22px 26px", marginBottom: 20 }}>
          <div style={{ fontSize: 9, letterSpacing: 5, color: "rgba(0,160,255,0.35)", marginBottom: 14 }}>▸ TARGET TICKER</div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ position: "relative", flex: 1 }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "rgba(0,160,255,0.35)", fontSize: 14 }}>$</span>
              <input
                value={ticker}
                onChange={e => setTicker(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && analyse()}
                placeholder="XLE, LMT, NVDA, AAPL..."
                style={{ width: "100%", boxSizing: "border-box", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(0,160,255,0.18)", borderRadius: 2, color: "#fff", padding: "13px 14px 13px 32px", fontSize: 16, fontFamily: "inherit", letterSpacing: 3, outline: "none", caretColor: "#00a0ff" }}
              />
            </div>
            <button
              onClick={analyse}
              disabled={loading || !ticker.trim()}
              style={{ background: loading ? "transparent" : "rgba(0,160,255,0.08)", border: "1px solid rgba(0,160,255,0.28)", color: loading ? "rgba(0,160,255,0.35)" : "#00a0ff", padding: "13px 26px", borderRadius: 2, cursor: loading ? "not-allowed" : "pointer", fontSize: 10, letterSpacing: 3, fontFamily: "inherit", transition: "all 0.2s", whiteSpace: "nowrap" }}
            >
              {loading ? `SCANNING${".".repeat(dots)}` : "ANALYSE ▸"}
            </button>
          </div>

          {history.length > 0 && (
            <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 9, letterSpacing: 3, color: "rgba(0,160,255,0.25)" }}>RECENT:</span>
              {history.map(t => (
                <button key={t} onClick={() => setTicker(t)}
                  style={{ background: "rgba(0,160,255,0.04)", border: "1px solid rgba(0,160,255,0.12)", color: "rgba(0,160,255,0.5)", padding: "3px 10px", borderRadius: 2, fontSize: 10, letterSpacing: 2, cursor: "pointer", fontFamily: "inherit" }}>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ border: "1px solid rgba(0,160,255,0.1)", borderRadius: 3, padding: 48, textAlign: "center", background: "rgba(0,160,255,0.015)" }}>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 20 }}>
              {[0,1,2,3,4].map(i => (
                <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: "#00a0ff", opacity: 0.3, animation: `p 1.2s ${i*0.18}s ease-in-out infinite` }} />
              ))}
            </div>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "rgba(0,160,255,0.4)" }}>SCANNING INTELLIGENCE FEEDS</div>
            <div style={{ fontSize: 10, color: "rgba(0,160,255,0.2)", marginTop: 10, letterSpacing: 2 }}>QUERYING MARKET DATA · ANALYSING SENTIMENT · GENERATING SIGNAL</div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ border: "1px solid rgba(255,68,102,0.25)", borderRadius: 3, padding: "16px 20px", background: "rgba(255,68,102,0.04)", color: "#ff4466", fontSize: 11, letterSpacing: 1 }}>
            ⚠ {error}
          </div>
        )}

        {/* Results */}
        {data && sig && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {/* Signal */}
            <div style={{ border: `1px solid ${sig.border}`, background: sig.bg, borderRadius: 3, padding: "26px 30px", boxShadow: sig.glow }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 9, letterSpacing: 5, color: "rgba(184,204,216,0.35)", marginBottom: 6 }}>TARGET ACQUIRED</div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: "#fff", letterSpacing: 5 }}>{data.ticker}</div>
                  <div style={{ fontSize: 11, color: "rgba(184,204,216,0.45)", marginTop: 5, letterSpacing: 1 }}>{data.company}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 38, fontWeight: 900, color: sig.color, letterSpacing: 7, textShadow: sig.glow }}>{data.signal}</div>
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 9, letterSpacing: 3, color: "rgba(184,204,216,0.3)", marginBottom: 5 }}>CONFIDENCE</div>
                    <div style={{ width: 130, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden", marginLeft: "auto" }}>
                      <div style={{ width: `${data.confidence}%`, height: "100%", background: sig.color, boxShadow: `0 0 6px ${sig.color}` }} />
                    </div>
                    <div style={{ fontSize: 13, color: sig.color, marginTop: 5, letterSpacing: 2 }}>{data.confidence}%</div>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 18, paddingTop: 18, borderTop: `1px solid ${sig.border}`, fontSize: 13, color: "rgba(184,204,216,0.65)", lineHeight: 1.7 }}>{data.summary}</div>
              <div style={{ marginTop: 12, padding: "10px 16px", background: "rgba(0,0,0,0.25)", borderRadius: 2, fontSize: 12, color: sig.color, letterSpacing: 1, borderLeft: `2px solid ${sig.color}` }}>
                ▸ {data.verdict}
              </div>
            </div>

            {/* Headlines */}
            <div style={{ border: "1px solid rgba(0,160,255,0.1)", background: "rgba(0,160,255,0.015)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ padding: "12px 20px", borderBottom: "1px solid rgba(0,160,255,0.08)", fontSize: 9, letterSpacing: 5, color: "rgba(0,160,255,0.4)" }}>
                ▸ INTELLIGENCE FEED — {data.headlines?.length} SIGNALS
              </div>
              {data.headlines?.map((h, i) => (
                <div key={i} style={{ borderBottom: i < data.headlines.length - 1 ? "1px solid rgba(0,160,255,0.06)" : "none" }}>
                  <div onClick={() => setExpanded(p => ({ ...p, [i]: !p[i] }))}
                    style={{ padding: "13px 20px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(0,160,255,0.03)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", gap: 8, marginBottom: 5, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 8, letterSpacing: 2, padding: "2px 7px", border: `1px solid ${SENT[h.sentiment]}`, color: SENT[h.sentiment], borderRadius: 1 }}>{h.sentiment?.toUpperCase()}</span>
                        <span style={{ fontSize: 8, letterSpacing: 2, padding: "2px 7px", border: `1px solid ${IMP[h.impact]}`, color: IMP[h.impact], borderRadius: 1 }}>{h.impact?.toUpperCase()} IMPACT</span>
                      </div>
                      <div style={{ fontSize: 13, color: "#b8ccd8", lineHeight: 1.4 }}>{h.title}</div>
                    </div>
                    <div style={{ color: "rgba(0,160,255,0.3)", fontSize: 12, flexShrink: 0, transform: expanded[i] ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</div>
                  </div>
                  {expanded[i] && (
                    <div style={{ padding: "0 20px 13px 36px", fontSize: 12, color: "rgba(184,204,216,0.5)", lineHeight: 1.7, borderLeft: "2px solid rgba(0,160,255,0.15)", marginLeft: 20 }}>
                      {h.detail}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Catalysts */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {["bullish","bearish"].map(type => (
                <div key={type} style={{ border: `1px solid ${type==="bullish" ? "rgba(0,255,136,0.12)" : "rgba(255,68,102,0.12)"}`, background: type==="bullish" ? "rgba(0,255,136,0.02)" : "rgba(255,68,102,0.02)", borderRadius: 3, padding: 16 }}>
                  <div style={{ fontSize: 9, letterSpacing: 4, marginBottom: 12, color: type==="bullish" ? "rgba(0,255,136,0.5)" : "rgba(255,68,102,0.5)" }}>
                    {type==="bullish" ? "▲ UPSIDE" : "▼ DOWNSIDE"}
                  </div>
                  {data.catalysts?.[type]?.map((c, i) => (
                    <div key={i} style={{ fontSize: 11, color: "rgba(184,204,216,0.55)", marginBottom: 8, lineHeight: 1.5, paddingLeft: 10, borderLeft: `1px solid ${type==="bullish" ? "rgba(0,255,136,0.18)" : "rgba(255,68,102,0.18)"}` }}>{c}</div>
                  ))}
                </div>
              ))}
            </div>

            {data.price_context && (
              <div style={{ border: "1px solid rgba(0,160,255,0.08)", borderRadius: 3, padding: "10px 16px", background: "rgba(0,0,0,0.15)", fontSize: 11, color: "rgba(184,204,216,0.35)", letterSpacing: 1 }}>
                <span style={{ color: "rgba(0,160,255,0.35)", marginRight: 8 }}>◈</span>{data.price_context}
              </div>
            )}

            <div style={{ textAlign: "center", fontSize: 8, letterSpacing: 3, color: "rgba(0,160,255,0.15)", paddingTop: 4 }}>
              JARVIS PHASE 01 · INFORMATIONAL PURPOSES ONLY · NOT FINANCIAL ADVICE
            </div>
          </div>
        )}

        {/* Idle */}
        {!loading && !data && !error && (
          <div style={{ textAlign: "center", padding: "50px 20px" }}>
            <div style={{ width: 56, height: 56, margin: "0 auto 18px", border: "1px solid rgba(0,160,255,0.18)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "rgba(0,160,255,0.25)" }}>◎</div>
            <div style={{ fontSize: 10, letterSpacing: 5, color: "rgba(0,160,255,0.25)" }}>AWAITING TARGET</div>
            <div style={{ fontSize: 11, color: "rgba(184,204,216,0.18)", marginTop: 8, letterSpacing: 1 }}>Enter a ticker symbol to begin intelligence gathering</div>
          </div>
        )}
      </div>

      <style>{`@keyframes p{0%,100%{opacity:.2;transform:scale(1)}50%{opacity:1;transform:scale(1.5)}} input::placeholder{color:rgba(0,160,255,0.2)} input:focus{border-color:rgba(0,160,255,0.35)!important}`}</style>
    </div>
  );
}