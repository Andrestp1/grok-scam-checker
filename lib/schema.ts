import { CONFIDENCES, SCAM_TYPES, VERDICTS } from "./types";

/** JSON Schema used for xAI structured outputs (strict). */
export const analysisJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "verdict",
    "confidence",
    "summary",
    "scam_types",
    "red_flags",
    "reassuring_signals",
    "next_steps",
  ],
  properties: {
    verdict: { type: "string", enum: [...VERDICTS] },
    confidence: { type: "string", enum: [...CONFIDENCES] },
    summary: { type: "string" },
    scam_types: { type: "array", items: { type: "string", enum: [...SCAM_TYPES] } },
    red_flags: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "quote", "why"],
        properties: {
          label: { type: "string" },
          quote: { type: "string" },
          why: { type: "string" },
        },
      },
    },
    reassuring_signals: { type: "array", items: { type: "string" } },
    next_steps: { type: "array", items: { type: "string" } },
  },
} as const;
