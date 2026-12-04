import { analysisJsonSchema } from "./schema";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import { CONFIDENCES, SCAM_TYPES, VERDICTS, type Analysis, type RedFlag, type ScamType } from "./types";

export class GrokError extends Error {
  constructor(
    message: string,
    public code: "upstream" | "timeout" | "internal",
    public status = 502,
  ) {
    super(message);
  }
}

export const DEFAULT_MODEL = "grok-4.3";
const TIMEOUT_MS = 45_000;

const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();

/** Validate and clean the model output. Never trust it blindly. */
export function sanitizeAnalysis(raw: unknown, original: string): Analysis {
  if (!raw || typeof raw !== "object") throw new GrokError("The AI returned an unexpected response.", "upstream");
  const r = raw as Record<string, unknown>;
  const verdict = VERDICTS.find((v) => v === r.verdict);
  const confidence = CONFIDENCES.find((c) => c === r.confidence);
  if (!verdict || !confidence) throw new GrokError("The AI returned an incomplete verdict.", "upstream");

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const haystack = norm(original);

  const red_flags: RedFlag[] = arr(r.red_flags)
    .map((f): RedFlag | null => {
      if (!f || typeof f !== "object") return null;
      const o = f as Record<string, unknown>;
      const label = str(o.label, 100);
      if (!label) return null;
      let quote = str(o.quote, 200);
      // Anti-hallucination: only show a quote if it truly appears in the user's message.
      if (quote && !haystack.includes(norm(quote))) quote = "";
      return { label, quote, why: str(o.why, 300) };
    })
    .filter((f): f is RedFlag => f !== null)
    .slice(0, 8);

  const scam_types = [...new Set(arr(r.scam_types).filter((t): t is ScamType => SCAM_TYPES.includes(t as ScamType)))].slice(0, 4);

  return {
    verdict,
    confidence,
    summary: str(r.summary, 500),
    scam_types,
    red_flags,
    reassuring_signals: arr(r.reassuring_signals).map((s) => str(s, 200)).filter(Boolean).slice(0, 5),
    next_steps: arr(r.next_steps).map((s) => str(s, 300)).filter(Boolean).slice(0, 7),
  };
}

export async function analyzeWithGrok(message: string, apiKey: string): Promise<{ analysis: Analysis; model: string }> {
  const baseUrl = (process.env.XAI_BASE_URL || "https://api.x.ai/v1").replace(/\/+$/, "");
  const model = process.env.XAI_MODEL || DEFAULT_MODEL;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(message) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "scam_analysis", strict: true, schema: analysisJsonSchema },
        },
      }),
    });
  } catch (e) {
    clearTimeout(timer);
    if ((e as Error)?.name === "AbortError") throw new GrokError("Grok took too long to respond.", "timeout", 504);
    throw new GrokError("Couldn't reach the Grok API.", "upstream");
  }
  clearTimeout(timer);

  if (!res.ok) {
    // Never echo upstream bodies (could include request details). Map to friendly messages only.
    if (res.status === 401 || res.status === 403) throw new GrokError("The Grok API key was rejected. Check XAI_API_KEY.", "upstream");
    if (res.status === 429) throw new GrokError("Grok is rate-limiting requests right now. Try again in a moment.", "upstream", 503);
    if (res.status === 404 || res.status === 400) throw new GrokError("The Grok API rejected the request. Check XAI_MODEL.", "upstream");
    throw new GrokError("The Grok API returned an error.", "upstream");
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new GrokError("The Grok API returned an unreadable response.", "upstream");
  }
  const content = (data as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new GrokError("Grok returned an empty response.", "upstream");

  let parsed: unknown;
  try {
    // Tolerate accidental code fences
    parsed = JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new GrokError("Grok returned malformed JSON.", "upstream");
  }
  return { analysis: sanitizeAnalysis(parsed, message), model };
}
