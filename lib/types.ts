export const VERDICTS = ["likely_scam", "suspicious", "looks_ok"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const CONFIDENCES = ["low", "medium", "high"] as const;
export type Confidence = (typeof CONFIDENCES)[number];

export const SCAM_TYPES = [
  "impersonation_fake_support",
  "crypto_investment",
  "romance_pig_butchering",
  "phishing_link",
  "advance_fee_prize",
  "money_mule",
  "fake_job",
  "overpayment_reversal",
  "other",
] as const;
export type ScamType = (typeof SCAM_TYPES)[number];

export const SCAM_TYPE_LABELS: Record<ScamType, string> = {
  impersonation_fake_support: "Impersonation / fake support",
  crypto_investment: "Crypto / investment scam",
  romance_pig_butchering: "Romance / pig butchering",
  phishing_link: "Phishing link",
  advance_fee_prize: "Advance fee / prize",
  money_mule: "Money mule recruitment",
  fake_job: "Fake job offer",
  overpayment_reversal: "Overpayment / reversal",
  other: "Other suspicious pattern",
};

export interface RedFlag {
  /** Short name of the red flag, e.g. "Manufactured urgency" */
  label: string;
  /** Exact phrase from the message that triggered it ("" if none, e.g. an absence) */
  quote: string;
  /** One plain-language sentence on why this matters */
  why: string;
}

export interface Analysis {
  verdict: Verdict;
  confidence: Confidence;
  summary: string;
  scam_types: ScamType[];
  red_flags: RedFlag[];
  reassuring_signals: string[];
  next_steps: string[];
}

export interface AnalyzeResponse extends Analysis {
  mode: "grok" | "demo";
  model?: string;
}

export interface ApiError {
  error: string;
  code: "bad_request" | "too_long" | "rate_limited" | "upstream" | "timeout" | "internal";
  /** True when an AI call failed but the offline demo check can still be used */
  demoAvailable?: boolean;
}

export const MAX_INPUT_CHARS = 4000;
