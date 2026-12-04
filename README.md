# Scam Checker

Paste a suspicious message (DM, text, email, social post, link, or a fake "X Money support" note) and get:

- a **verdict**: Likely scam / Suspicious / Looks OK, with a confidence level
- the **scam type(s)**: impersonation / fake support, crypto or investment, romance / pig butchering, phishing link, advance fee / prize, money mule recruitment, fake job offer, overpayment / reversal
- the **red flags**, each with the exact phrase that triggered it quoted from your message
- plain-language **next steps**

Built with [Grok](https://x.ai) by [@AndresToledoUS](https://x.com/AndresToledoUS). Next.js 16 (App Router), React 19, TypeScript, zero client-side dependencies beyond React.

> Educational tool, not financial or legal advice.

## How it works

| Piece | What it does |
| --- | --- |
| `app/api/analyze/route.ts` | The only backend. Validates input (max 4,000 chars), rate-limits, calls Grok **server-side**, returns JSON. The API key never reaches the browser. |
| `lib/grok.ts` | Calls the xAI API (`https://api.x.ai/v1/chat/completions`, OpenAI-compatible) with **strict JSON-schema structured output**, a 45 s timeout and friendly error mapping. The reply is validated again, and any quote that isn't actually in your message is dropped (anti-hallucination). |
| `lib/prompt.ts` | The system prompt: fraud typologies (impersonation, pig butchering, mule recruitment, overpayment, etc.), decision rules, and a prompt-injection guard (the pasted message is treated as untrusted data). |
| `lib/demo.ts` | **Demo mode**: a transparent, rules-based analyzer (about 30 readable regex rules plus link checks). Used automatically when no key is set, and as an opt-in fallback if the Grok call fails. Always labeled "Demo mode" in the UI. |
| `components/Checker.tsx` | The UI: input, 6 clickable examples, result card, highlighted phrases. |

**Privacy:** nothing is stored. No database, no cookies, no analytics, no `localStorage`, and the server never logs message content. In Grok mode the message is sent to the xAI API only to produce the result (the request sets no storage flag, but see xAI's own data policy).

## Run it locally

Requires Node 20+ (tested on Node 24).

```bash
npm install
npm run dev          # http://localhost:3000, demo mode (no key needed)
```

### Enable Grok

Get an API key at <https://console.x.ai>, then:

```bash
cp .env.example .env.local
# edit .env.local and set:
XAI_API_KEY=xai-...your-key...
```

Restart `npm run dev`. The badge above the input changes from **Demo mode** to **Powered by Grok**.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `XAI_API_KEY` | No (demo mode without it) | none | xAI API key. **Server-side only.** Never prefix it with `NEXT_PUBLIC_`. |
| `XAI_MODEL` | No | `grok-4.3` | Any xAI chat model that supports structured outputs (see <https://docs.x.ai/docs/models>). |
| `XAI_BASE_URL` | No | `https://api.x.ai/v1` | Override for testing or a proxy. |

### Other commands

```bash
npm run build && npm start   # production build
npm test                     # end-to-end API tests (needs a build first; uses a mock xAI server)
npm run artifacts            # regenerates screenshots + screen recording in artifacts/ (needs Chrome; set CHROME_PATH if not at /usr/bin/google-chrome)
```

## Push to GitHub

The repo is already initialized with a first commit.

```bash
# 1. Create an empty repo at https://github.com/new (e.g. "scam-checker"), no README/license.
# 2. Then:
git remote add origin https://github.com/<your-username>/scam-checker.git
git branch -M main
git push -u origin main
```

`.env*` files are git-ignored so your key can't be committed by accident. (Optional: before pushing, set your own commit author with `git config user.name "..." && git config user.email "..."` and `git commit --amend --reset-author`.)

## Deploy on Vercel

1. Go to <https://vercel.com/new> and import the GitHub repo. Vercel detects Next.js; keep the defaults.
2. Under **Environment Variables**, add `XAI_API_KEY` (and optionally `XAI_MODEL`) for Production (and Preview if you want).
3. Click **Deploy**. Without the key the site still works in clearly-labeled demo mode.

CLI alternative: `npx vercel` then `npx vercel env add XAI_API_KEY` and `npx vercel --prod`.

Notes for production:
- The built-in rate limiter (20 checks / 10 min per IP) is in-memory and per serverless instance, which is fine for a portfolio demo. For real traffic, add Vercel's WAF rate limiting or Upstash Ratelimit, and set a spending limit on your xAI key.
- Route handler `maxDuration` is 60 s (Hobby plan allows this for Node functions).

## Project layout

```
app/            layout, page, global styles, /api/analyze route
components/     Checker.tsx (client UI)
lib/            types, JSON schema, system prompt, Grok client, demo rules, examples, rate limiter
scripts/        test.mjs (e2e API tests), artifacts.mjs (Playwright screenshots + recording)
artifacts/      screenshots and demo recording
```

## Limitations

- It reads text only. It can't open links, check live websites, or verify who a sender is.
- AI and rules both make mistakes. "Looks OK" is never a guarantee of safety.
- Demo mode only recognizes known phrases and link patterns.
