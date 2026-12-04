import { NextResponse } from "next/server";
import { runDemoAnalysis } from "@/lib/demo";
import { analyzeWithGrok, GrokError } from "@/lib/grok";
import { rateLimit } from "@/lib/ratelimit";
import { MAX_INPUT_CHARS, type AnalyzeResponse, type ApiError } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" };

function fail(status: number, body: ApiError, extra: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...noStore, ...extra } });
}

/** Tells the UI which mode is active. Never exposes the key. */
export async function GET() {
  return NextResponse.json({ mode: process.env.XAI_API_KEY ? "grok" : "demo" }, { headers: noStore });
}

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const rl = rateLimit(ip);
  if (!rl.ok) {
    return fail(429, { error: "Too many checks in a short time. Please wait a few minutes and try again.", code: "rate_limited" }, { "Retry-After": String(rl.retryAfter) });
  }

  let body: { message?: unknown; demo?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, { error: "Invalid request.", code: "bad_request" });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return fail(400, { error: "Paste a message to check first.", code: "bad_request" });
  if (message.length > MAX_INPUT_CHARS) {
    return fail(413, { error: `That's too long. Please paste up to ${MAX_INPUT_CHARS.toLocaleString()} characters.`, code: "too_long" });
  }

  const apiKey = process.env.XAI_API_KEY?.trim();
  const useGrok = !!apiKey && body.demo !== true;

  try {
    if (useGrok) {
      const { analysis, model } = await analyzeWithGrok(message, apiKey!);
      const out: AnalyzeResponse = { ...analysis, mode: "grok", model };
      return NextResponse.json(out, { headers: noStore });
    }
    const out: AnalyzeResponse = { ...runDemoAnalysis(message), mode: "demo" };
    return NextResponse.json(out, { headers: noStore });
  } catch (e) {
    if (e instanceof GrokError) {
      return fail(e.status, { error: e.message, code: e.code, demoAvailable: true });
    }
    // Deliberately no logging of the message or request body.
    return fail(500, { error: "Something went wrong on our side.", code: "internal", demoAvailable: true });
  }
}
