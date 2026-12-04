"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXAMPLES } from "@/lib/examples";
import {
  MAX_INPUT_CHARS,
  SCAM_TYPE_LABELS,
  type AnalyzeResponse,
  type ApiError,
  type Verdict,
} from "@/lib/types";

const VERDICT_UI: Record<Verdict, { label: string; tone: string; blurb: string }> = {
  likely_scam: { label: "Likely scam", tone: "bad", blurb: "Don't engage." },
  suspicious: { label: "Suspicious", tone: "warn", blurb: "Verify before acting." },
  looks_ok: { label: "Looks OK", tone: "good", blurb: "No clear red flags found." },
};

const CONF_LEVEL = { low: 1, medium: 2, high: 3 } as const;

function VerdictIcon({ verdict }: { verdict: Verdict }) {
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (verdict === "looks_ok")
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.7 2.7L16 9.5" />
      </svg>
    );
  if (verdict === "suspicious")
    return (
      <svg {...common} aria-hidden="true">
        <path d="M12 3l10 18H2L12 3z" />
        <path d="M12 10v4M12 17.5v.01" />
      </svg>
    );
  return (
    <svg {...common} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
    </svg>
  );
}

/** Highlight the quoted red-flag phrases inside the user's own message. */
function Highlighted({ text, quotes }: { text: string; quotes: string[] }) {
  const parts = useMemo(() => {
    const lower = text.toLowerCase();
    const ranges: [number, number][] = [];
    for (const q of quotes) {
      const needle = q.toLowerCase();
      if (!needle) continue;
      const i = lower.indexOf(needle);
      if (i >= 0) ranges.push([i, i + needle.length]);
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([...r]);
    }
    const out: { t: string; hit: boolean }[] = [];
    let pos = 0;
    for (const [s, e] of merged) {
      if (s > pos) out.push({ t: text.slice(pos, s), hit: false });
      out.push({ t: text.slice(s, e), hit: true });
      pos = e;
    }
    if (pos < text.length) out.push({ t: text.slice(pos), hit: false });
    return out;
  }, [text, quotes]);

  return (
    <p className="mirror">
      {parts.map((p, i) => (p.hit ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>))}
    </p>
  );
}

export default function Checker({ initialMode }: { initialMode: "grok" | "demo" }) {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [activeExample, setActiveExample] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function run(message: string, demo = false) {
    const body = message.trim();
    if (!body || loading) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    setResult(null);
    setChecked(body);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: body, demo }),
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setError((data as ApiError) ?? { error: "Something went wrong. Please try again.", code: "internal" });
      } else {
        setResult(data as AnalyzeResponse);
        requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError({ error: "Network problem. Check your connection and try again.", code: "internal" });
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  function pickExample(id: string) {
    const ex = EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setText(ex.text);
    setActiveExample(id);
    void run(ex.text);
  }

  function clearAll() {
    abortRef.current?.abort();
    setText("");
    setChecked("");
    setResult(null);
    setError(null);
    setActiveExample(null);
    setLoading(false);
  }

  const ui = result ? VERDICT_UI[result.verdict] : null;
  const quotes = result?.red_flags.map((f) => f.quote).filter(Boolean) ?? [];
  const over = text.length > MAX_INPUT_CHARS;

  return (
    <>
      <section className="card" aria-labelledby="input-h">
        <div className="card-head">
          <h2 id="input-h">Paste the message</h2>
          <span className={`mode ${initialMode}`} title={initialMode === "grok" ? "Analysis by Grok" : "No API key set: using the rules-based demo"}>
            <i aria-hidden="true" />
            {initialMode === "grok" ? "Powered by Grok" : "Demo mode"}
          </span>
        </div>

        <label htmlFor="msg" className="sr">Suspicious message text</label>
        <textarea
          id="msg"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActiveExample(null);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void run(text);
          }}
          placeholder="Paste a DM, text, email, social post, link, or a 'support' message…"
          rows={6}
          spellCheck={false}
          autoComplete="off"
          aria-describedby="privacy-note"
        />
        <div className="row">
          <span className={`count ${over ? "over" : ""}`}>
            {text.length.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
          </span>
          <div className="actions">
            {(text || result || error) && (
              <button type="button" className="ghost" onClick={clearAll}>
                Clear
              </button>
            )}
            <button type="button" className="primary" onClick={() => run(text)} disabled={loading || !text.trim() || over}>
              {loading ? (
                <>
                  <span className="spin" aria-hidden="true" /> Checking…
                </>
              ) : (
                "Check message"
              )}
            </button>
          </div>
        </div>

        <p id="privacy-note" className="privacy">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 018 0v3" />
          </svg>
          Private by design: your message is never stored or logged.{" "}
          {initialMode === "grok"
            ? "It's sent securely to the Grok API only to produce this result."
            : "In demo mode it's checked on the server with simple rules and goes nowhere else."}{" "}
          Please don't paste passwords or full card numbers.
        </p>

        <div className="examples">
          <p className="examples-h">Or try an example</p>
          <ul className="chips">
            {EXAMPLES.map((ex) => (
              <li key={ex.id}>
              <button
                type="button"
                className={`chip ${activeExample === ex.id ? "on" : ""}`}
                onClick={() => pickExample(ex.id)}
                disabled={loading}
              >
                <span className="chip-title">{ex.title}</span>
                <span className="chip-tag">{ex.tag}</span>
              </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div ref={resultRef} className="result-anchor" aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className="card skeleton" aria-label="Analyzing">
            <div className="sk sk-title" />
            <div className="sk" />
            <div className="sk sk-short" />
          </div>
        )}

        {error && !loading && (
          <div className="card error" role="alert">
            <h2>Couldn't finish the check</h2>
            <p>{error.error}</p>
            {error.demoAvailable && (
              <button type="button" className="secondary" onClick={() => run(checked, true)}>
                Run the offline demo check instead
              </button>
            )}
          </div>
        )}

        {result && ui && !loading && (
          <article className={`card result ${ui.tone}`} data-testid="result">
            <div className="verdict">
              <div className="v-icon">
                <VerdictIcon verdict={result.verdict} />
              </div>
              <div className="v-main">
                <p className="v-kicker">Verdict</p>
                <h2 className="v-title" data-testid="verdict">{ui.label}</h2>
                <div className="conf" aria-label={`${result.confidence} confidence`}>
                  <span className="bars" aria-hidden="true">
                    {[1, 2, 3].map((n) => (
                      <i key={n} className={n <= CONF_LEVEL[result.confidence] ? "on" : ""} />
                    ))}
                  </span>
                  <span className="conf-label capitalize">{result.confidence} confidence</span>
                </div>
              </div>
            </div>

            {result.mode === "demo" && (
              <p className="demo-banner">
                <strong>Demo mode:</strong> this result came from simple keyword rules, not AI. Add an xAI API key to
                get Grok's full analysis.
              </p>
            )}

            <p className="summary">{result.summary}</p>

            {result.scam_types.length > 0 && (
              <div className="block">
                <h3>Scam type{result.scam_types.length > 1 ? "s" : ""}</h3>
                <div className="tags">
                  {result.scam_types.map((t) => (
                    <span key={t} className="tag">
                      {SCAM_TYPE_LABELS[t]}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {result.red_flags.length > 0 && (
              <div className="block">
                <h3>{result.verdict === "looks_ok" ? "Worth noting" : "Red flags found"}</h3>
                <ul className="flags">
                  {result.red_flags.map((f, i) => (
                    <li key={i}>
                      <p className="flag-label">{f.label}</p>
                      {f.quote && <blockquote>“{f.quote}”</blockquote>}
                      {f.why && <p className="flag-why">{f.why}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.reassuring_signals.length > 0 && (
              <div className="block">
                <h3>Reassuring signs</h3>
                <ul className="plain">
                  {result.reassuring_signals.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {quotes.length > 0 && (
              <details className="block mirror-wrap">
                <summary>See the flagged phrases in your message</summary>
                <Highlighted text={checked} quotes={quotes} />
              </details>
            )}

            <div className="block steps">
              <h3>What to do next</h3>
              <ol>
                {result.next_steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <p className="meta">
              {result.mode === "grok" ? `Analysis by Grok${result.model ? ` (${result.model})` : ""}.` : "Rules-based demo analysis."} A scam checker
              can be wrong: when in doubt, contact the company through its official app or website.
            </p>
          </article>
        )}
      </div>

      <section className="resources" aria-labelledby="res-h">
        <h2 id="res-h">If you've already been scammed</h2>
        <p>
          Call your bank or card issuer right away, change affected passwords, and report it. In the US:{" "}
          <a href="https://reportfraud.ftc.gov" target="_blank" rel="noopener noreferrer">reportfraud.ftc.gov</a> and{" "}
          <a href="https://www.ic3.gov" target="_blank" rel="noopener noreferrer">ic3.gov</a>. Elsewhere, use your national fraud-reporting service.
        </p>
      </section>

      <p className="disclaimer">
        <strong>Educational tool, not financial or legal advice.</strong> Results are automated, can be wrong, and never
        guarantee a message is safe or fraudulent. If you're unsure, don't act on the message; contact the organization
        directly through a channel you trust.
      </p>
    </>
  );
}
