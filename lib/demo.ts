import { SCAM_TYPE_LABELS } from "./types";
import type { Analysis, Confidence, RedFlag, ScamType, Verdict } from "./types";

/**
 * Transparent rules-based demo analyzer. No AI, no network.
 * Every rule is visible below: a regex, a weight, a scam type and a plain explanation.
 */
interface Rule {
  id: string;
  label: string;
  why: string;
  type: ScamType | null;
  weight: number;
  re: RegExp;
}

const RULES: Rule[] = [
  {
    id: "secret-codes",
    label: "Asks for a code, PIN, password or seed phrase",
    why: "Real companies never ask you to send one-time codes, PINs, passwords or recovery phrases by message. Anyone who has them can take over your account.",
    type: "impersonation_fake_support",
    weight: 5,
    re: /\b(?:(?:verification|security|one[- ]?time|login|sms|2fa|otp)\s+code|\botp\b|\bpin(?:\s+code)?\b|passwords?|passcode|seed\s+phrase|recovery\s+phrase|private\s+key|secret\s+words)\b[^.\n]{0,60}\b(?:send|share|provide|reply|confirm|enter|give|forward|read\s+out|tell)|\b(?:send|share|provide|reply\s+with|confirm|enter|give|forward|read\s+out|tell\s+us)\b[^.\n]{0,50}\b(?:(?:verification|security|one[- ]?time|login|sms|2fa)\s+code|\botp\b|\bpin\b|password|passcode|seed\s+phrase|recovery\s+phrase|private\s+key)/i,
  },
  {
    id: "remote-access",
    label: "Asks you to install remote-access software",
    why: "Scammers use screen-sharing tools to see your banking apps and move money while you watch.",
    type: "impersonation_fake_support",
    weight: 5,
    re: /\b(?:anydesk|teamviewer|quick\s?support|ultraviewer|remote\s+(?:access|desktop|session)|screen[- ]?shar(?:e|ing))/i,
  },
  {
    id: "safe-account",
    label: "Tells you to move money to a 'safe' account",
    why: "No bank or payments provider will ever tell you to transfer funds to a 'safe', 'secure' or 'holding' account. This is a classic impersonation fraud script.",
    type: "impersonation_fake_support",
    weight: 5,
    re: /\b(?:safe|secure|protected|holding|temporary|escrow|compliance)\s+(?:account|wallet)\b|\bmove\s+(?:your\s+)?(?:funds|money|balance)/i,
  },
  {
    id: "fake-support",
    label: "Claims to be official support, security or compliance",
    why: "Unsolicited 'support' or 'security team' contact is the most common way scammers impersonate a platform or payments app. Real support does not message you first.",
    type: "impersonation_fake_support",
    weight: 3,
    re: /\b(?:x\s?money|x\s?payments?|payments?\s+support|account\s+(?:security|compliance|verification)\s+(?:team|department)|(?:security|support|compliance|fraud|billing|verification)\s+(?:team|department|desk|agent|officer)|official\s+support|customer\s+(?:care|support)\s+(?:team|agent)|(?:paypal|venmo|zelle|cash\s?app|coinbase|binance|apple|amazon|microsoft)\s+(?:support|security|team))/i,
  },
  {
    id: "account-issue",
    label: "Warns of a locked, restricted or suspicious account",
    why: "Fear of losing access is used to rush you into acting without checking. Check your account by opening the official app yourself.",
    type: "impersonation_fake_support",
    weight: 3,
    re: /\b(?:account|wallet|profile|payment|card)\b[^.\n]{0,40}\b(?:suspended|locked|restricted|limited|frozen|disabled|on\s+hold|compromised|breached|flagged|closed|deactivated)\b|\b(?:suspicious|unusual|unauthori[sz]ed)\s+(?:activity|login|sign[- ]?in|transaction|access)\b|\bfailed\s+(?:kyc|verification)/i,
  },
  {
    id: "urgency",
    label: "Manufactured urgency or a threat deadline",
    why: "Scammers rush you so you don't stop and verify. Legitimate organizations give you time and other ways to respond.",
    type: null,
    weight: 2,
    re: /\b(?:immediately|right\s+away|within\s+(?:\d+|one|two|three|a)\s*(?:hours?|hrs?|minutes?|mins?|days?)|asap|urgent(?:ly)?|act\s+now|final\s+(?:notice|warning)|last\s+chance|expires?\s+(?:today|soon|in)|(?:or|otherwise)\s+(?:your\s+)?(?:account|funds|access)[^.\n]{0,30}(?:will|be)\s+(?:be\s+)?(?:closed|suspended|terminated|frozen|lost|permanently)|before\s+it'?s\s+too\s+late|only\s+\d+\s+(?:spots?|left|slots?))/i,
  },
  {
    id: "secrecy",
    label: "Asks you to keep it secret",
    why: "Secrecy keeps friends, family and your bank from spotting the scam. Real organizations never ask you to hide a request from your bank or family.",
    type: null,
    weight: 3,
        re: /\b(?:do\s*n['o]?t|don'?t|never)\s+(?:tell|discuss|inform|mention)\b[^.\n]{0,40}\b(?:anyone|bank|family|friends?|others|staff|manager)|\b(?:do\s*n['o]?t|don'?t|never)\s+share\s+(?:this|the)\s+(?:message|conversation|offer|opportunity|chat|email)|\bkeep\s+(?:this|it)\s+(?:confidential|secret|between\s+us|private)\b|\bstrictly\s+confidential\b/i,
  },
  {
    id: "gift-crypto-pay",
    label: "Requests payment by gift card, crypto, wire or payment app",
    why: "Gift cards, crypto and wires are hard or impossible to reverse. They are the payment methods scammers prefer; legitimate agencies and companies do not demand them.",
    type: null,
    weight: 4,
    re: /\b(?:gift\s?cards?|itunes\s+cards?|google\s+play\s+cards?|steam\s+cards?|bitcoin|btc|usdt|tether|ethereum|crypto(?:currency)?\s+(?:wallet|deposit|transfer|payment)|western\s+union|moneygram|(?:via|through|using|by)\s+(?:zelle|cash\s?app|venmo)|wire\s+(?:transfer|the\s+(?:money|funds)))/i,
  },
  {
    id: "guaranteed-returns",
    label: "Guaranteed or unrealistic returns",
    why: "No real investment guarantees profit. 'Guaranteed', 'risk-free' or daily-percentage returns are the hallmark of investment fraud.",
    type: "crypto_investment",
    weight: 5,
    re: /\b(?:guaranteed\s+(?:returns?|profits?|income|payouts?|earnings?)|risk[- ]?free|no\s+risk|\d{2,4}\s?%\s+(?:returns?|profit|roi|daily|weekly|monthly|in\s+\d+)|(?:double|triple|10x|100x)\s+(?:your\s+)?(?:money|investment|deposit|crypto|btc|bitcoin)|(?:daily|weekly)\s+(?:profits?|returns?|income)|passive\s+income|insider\s+(?:tip|signal|info)|trading\s+(?:bot|signals?|mentor)|ai\s+trading)/i,
  },
  {
    id: "invest-platform",
    label: "Pushes you to deposit into an investment platform or app",
    why: "Fake trading apps show made-up gains to coax bigger deposits, then block withdrawals. Do not fund platforms recommended by someone you only met online.",
    type: "crypto_investment",
    weight: 3,
    re: /\b(?:invest(?:ment)?\s+(?:platform|opportunity|app|group|plan)|trading\s+(?:platform|app|account)|mining\s+pool|private\s+platform|liquidity\s+(?:pool|mining)|staking\s+(?:pool|reward)|forex|usdt|deposit\s+(?:to|into|at)\s+(?:the|my|our)|withdrawal\s+(?:fee|tax)|whitelist(?:ed)?\s+(?:your\s+)?wallet|airdrop|giveaway|presale)/i,
  },
  {
    id: "recovery-scam",
    label: "Offers to recover lost money for a fee",
    why: "'Recovery' services contacting you are usually a second scam targeting past victims. Genuine agencies do not charge up-front fees to recover funds.",
    type: "advance_fee_prize",
    weight: 4,
    re: /\b(?:recover(?:y)?\s+(?:your\s+)?(?:lost\s+|stolen\s+)?(?:funds|money|crypto|assets)|fund\s+recovery|chargeback\s+(?:service|specialist)|asset\s+recovery)/i,
  },
  {
    id: "prize-fee",
    label: "You've won something, but must pay or share details to claim it",
    why: "Real prizes and refunds are never released after you pay a 'fee', 'tax' or 'shipping' charge. Paying up front is the scam.",
    type: "advance_fee_prize",
    weight: 5,
    re: /\b(?:you(?:'ve|\s+have)?\s+(?:been\s+selected|won|are\s+(?:a|the)\s+winner)|congratulations[^.\n]{0,40}(?:won|winner|selected|prize)|lottery|sweepstakes?|inheritance|unclaimed\s+(?:funds|prize|package)|claim\s+your\s+(?:prize|reward|refund|gift|funds)|(?:release|processing|clearance|customs|handling|delivery|shipping|transfer|admin(?:istration)?)\s+(?:fee|charge|tax|duty)s?\b|pay\s+(?:a\s+)?(?:small\s+)?(?:fee|tax|duty))/i,
  },
  {
    id: "unexpected-contact",
    label: "Out-of-the-blue friendly contact",
    why: "Romance and pig-butchering scammers open with a 'wrong number' or friendly stranger message, then build trust over days or weeks before introducing money.",
    type: "romance_pig_butchering",
    weight: 3,
    re: /\b(?:wrong\s+number|(?:i\s+)?(?:think\s+)?(?:i\s+)?texted\s+the\s+wrong|we\s+(?:matched|met)\s+(?:on|online)|my\s+(?:dear|darling|sweetheart|love)\b|sweetheart|i\s+(?:am|work|'m)\s+(?:currently\s+)?(?:an?\s+)?(?:offshore|oil\s+rig|army|military|soldier|deployed|surgeon|widow(?:er)?)|(?:uncle|aunt|mentor|cousin|teacher|friend)\s+(?:taught|showed|made|helped)\s+(?:me)?)/i,
  },
  {
    id: "private-chat",
    label: "Pushes you to a private chat app",
    why: "Scammers move targets to WhatsApp, Telegram or similar apps where platform safety systems can't see the conversation.",
    type: null,
    weight: 2,
    re: /\b(?:(?:add|text|message|msg|contact|reach|chat)\s+(?:with\s+)?(?:me|us)?\s*(?:on|via|at|through)?\s*(?:whatsapp|telegram|signal|wechat|line\s+app|viber)|(?:whatsapp|telegram)\s*[:@+\d]|@[a-z0-9_]{3,}\s*(?:on\s+telegram)?(?=.*telegram)|dm\s+(?:me|us)|inbox\s+me)/i,
  },
  {
    id: "no-video",
    label: "Avoids live video or in-person contact",
    why: "A refusal or excuse to avoid a live video call is common when the person isn't who their photos claim.",
    type: "romance_pig_butchering",
    weight: 3,
    re: /\b(?:can'?t|cannot|unable\s+to|not\s+able\s+to)\s+(?:do\s+|have\s+|make\s+)?(?:a\s+)?(?:video\s+call|video\s+chat|facetime|meet)/i,
  },
  {
    id: "money-request",
    label: "Asks you to send money to someone you haven't met in person",
    why: "Requests for money from someone you only know online, however convincing the story, are a core feature of romance and emergency scams.",
    type: "romance_pig_butchering",
    weight: 3,
    re: /\b(?:send|wire|transfer|loan|lend)\s+(?:me\s+)?(?:some\s+)?(?:\$|usd|money|funds|cash|£|€)|\bneed\s+(?:your\s+)?(?:help\s+)?(?:with\s+)?(?:\$\s?\d|money|funds)|\bemergency\b[^.\n]{0,40}\b(?:money|funds|cash|help|pay)|\bstart\s+(?:with\s+)?(?:just\s+|only\s+)?(?:\$|usd\s?)\s?\d[\d,]*/i,
  },
  {
    id: "mule-role",
    label: "Job is receiving money into your own account",
    why: "Receiving and moving money for a stranger is how money mules launder stolen funds. Mules can lose their accounts and face criminal charges even when they were deceived.",
    type: "money_mule",
    weight: 5,
    re: /\b(?:payment\s+(?:processing\s+)?(?:processor|agent|handler|coordinator|specialist|assistant)|payments?\s+processing|transfer\s+agent|remote\s+finance|finance\s+(?:assistant|agent)|receiv(?:e|ing)\s+(?:payments?\s+|funds\s+|money\s+)?(?:and\s+)?(?:forward|transfer|send|into\s+your)|use\s+your\s+(?:own\s+|personal\s+)?(?:bank|personal|crypto)\s+account|into\s+your\s+(?:own\s+)?(?:bank\s+)?account|funds\s+(?:will\s+)?(?:be\s+)?(?:sent|deposited)\s+(?:to|into)\s+your)/i,
  },
  {
    id: "mule-commission",
    label: "Keep a commission and forward the rest",
    why: "'Keep a cut and pass the rest on' is the textbook money-mule arrangement. The money is typically stolen or scam proceeds.",
    type: "money_mule",
    weight: 5,
    re: /\b(?:keep\s+(?:\d+\s?%|a\s+(?:small\s+)?(?:commission|percentage|cut|fee))|(?:\d+\s?%)\s+(?:as\s+(?:your\s+)?)?(?:commission|of\s+(?:each|every|the)\s+(?:payment|transfer|transaction))|forward\s+(?:the\s+)?(?:rest|remaining|remainder|funds|payments?|money|balance)|send\s+(?:the\s+)?(?:rest|remaining|remainder)\s+(?:on\s+)?(?:to|via))/i,
  },
  {
    id: "recruiter",
    label: "Unsolicited recruiter or job approach",
    why: "Fake recruiters message out of the blue, often over chat apps, and hire instantly with no real interview.",
    type: "fake_job",
    weight: 3,
    re: /\b(?:(?:we|i)\s+(?:found|saw|came\s+across)\s+your\s+(?:resume|cv|profile)|(?:we(?:'re|\s+are)\s+)?hiring|recruit(?:ing|er)|job\s+offer|work\s+from\s+home|part[- ]time\s+(?:job|work|role)|remote\s+(?:job|position|work|role)|(?:great\s+)?fit\s+for\s+(?:a|our|the)\s+[\w\s-]{0,30}role|start\s+today|(?:like|rate|review|click)\s+(?:and\s+)?(?:to\s+)?earn|complete\s+(?:simple\s+)?tasks?)/i,
  },
  {
    id: "too-good-pay",
    label: "High pay for little work or experience",
    why: "Legitimate employers don't pay hundreds per day for a couple of hours of unskilled work.",
    type: "fake_job",
    weight: 3,
    re: /\b(?:earn\s+(?:up\s+to\s+)?\$?\s?\d[\d,]*\s*(?:\/|per|a|each)\s*(?:day|hour|hr|week)|\$\s?\d[\d,]*\s*(?:\/|per|a)\s*(?:day|week)|no\s+(?:experience|interview|skills?)\s+(?:is\s+)?(?:needed|required|necessary)|(?:\d+|two|few)\s+hours?\s+(?:a|per)\s+day|get\s+paid\s+(?:daily|instantly))/i,
  },
  {
    id: "job-fee",
    label: "Asks you to pay for equipment, training or checks",
    why: "Real employers don't make you pay up front. This is a common way fake job offers extract money.",
    type: "fake_job",
    weight: 4,
    re: /\b(?:(?:buy|purchase|pay\s+for)\s+(?:your\s+own\s+)?(?:equipment|laptop|software|training|starter\s+kit)|(?:training|equipment|background[- ]check|onboarding|starter\s+kit|registration)\s+(?:fee|cost|payment|deposit)|deposit\s+(?:to|before)\s+(?:start|begin|unlock))/i,
  },
  {
    id: "overpay-sent",
    label: "Claims they sent too much or paid by mistake",
    why: "Fake or bad payments bounce days later. An 'accidental' overpayment is the setup for asking you to send real money back.",
    type: "overpayment_reversal",
    weight: 4,
    re: /\b(?:overpa(?:id|yment|y)|sent\s+(?:you\s+)?(?:too\s+much|extra|the\s+wrong\s+amount|\$[\d,]+\s+instead|by\s+mistake|in\s+error)|(?:accidentally|mistakenly)\s+(?:sent|paid|transferred)|(?:sent|transferred)\s+(?:it\s+)?(?:to\s+you\s+)?(?:by\s+mistake|in\s+error)|(?:cheque|check)\s+(?:for\s+more|is\s+(?:for\s+)?more))/i,
  },
  {
    id: "overpay-return",
    label: "Asks you to refund or forward the difference",
    why: "If you send real money back (or to a 'shipping agent') and their payment later reverses, you lose both the money and the item.",
    type: "overpayment_reversal",
    weight: 5,
    re: /\b(?:(?:refund|return|send\s+back|wire\s+back|transfer\s+back)\s+(?:me\s+)?(?:the\s+|that\s+)?(?:difference|extra|excess|balance|overpayment|remaining|rest)|(?:send|pay)\s+(?:the\s+)?(?:extra|excess|difference)\s+(?:to|back)|(?:shipping|pickup|delivery)\s+agent|reverse\s+(?:the\s+)?(?:payment|transfer|transaction))/i,
  },
  {
    id: "pending-until",
    label: "Says the payment is held until you act",
    why: "Real payments don't stay 'pending' until you send money. This fake-hold line pressures you into paying first.",
    type: "overpayment_reversal",
    weight: 4,
    re: /\b(?:payment\s+(?:is\s+)?(?:pending|on\s+hold|held)\s+until|pending\s+(?:release|clearance)\s+(?:until|after)|funds\s+(?:will\s+)?(?:be\s+)?released\s+(?:once|after|when)\s+you|(?:fake|screenshot\s+of)\s+(?:payment|receipt))/i,
  },
  {
    id: "click-login",
    label: "Asks you to click a link to log in, verify or claim",
    why: "Phishing messages push you to a lookalike page that steals your login or card details. Open the official app or type the address yourself.",
    type: "phishing_link",
    weight: 3,
    re: /\b(?:click|tap|open|visit|follow|use|go\s+to|log\s?in\s+(?:at|via|through)|sign\s?in\s+(?:at|via|through))\b[^.\n]{0,50}\b(?:link|here|below|url|website|page|portal|https?:\/\/)|\b(?:verify|confirm|update|secure|restore|unlock|reactivate)\s+(?:your\s+)?(?:account|identity|details|information|payment|card|wallet|login)\b|\bscan\s+(?:the\s+)?qr\b/i,
  },
  {
    id: "package",
    label: "Delivery or toll notice demanding a small payment",
    why: "'Missed delivery' and 'unpaid toll' texts are mass-sent phishing designed to capture card details.",
    type: "phishing_link",
    weight: 3,
    re: /\b(?:(?:package|parcel|delivery|shipment)\b[^.\n]{0,50}\b(?:held|undeliverable|failed|pending|on\s+hold|could\s+not\s+be\s+delivered|redeliver|fee|address)|unpaid\s+toll|outstanding\s+(?:toll|balance|fine)|(?:usps|ups|fedex|dhl|royal\s+mail)\b[^.\n]{0,40}\b(?:fee|address|redeliver|held))/i,
  },
  {
    id: "generic-greeting",
    label: "Generic greeting, no personal detail",
    why: "Mass-sent scams rarely know your name or your account details.",
    type: null,
    weight: 1,
    re: /^\s*(?:dear\s+(?:customer|user|client|sir\/?madam|sir|madam|valued\s+\w+|account\s+holder|beneficiary|friend|winner)|hello\s+(?:customer|user|dear)|attention\s*:?\s*\w*)/i,
  },
  {
    id: "authority-threat",
    label: "Threatens arrest, legal action or a fine",
    why: "Government and law-enforcement agencies do not demand immediate payment by message or threaten arrest over text/DM.",
    type: "impersonation_fake_support",
    weight: 4,
    re: /\b(?:arrest(?:ed)?\s+warrant|you\s+will\s+be\s+arrested|legal\s+action|(?:irs|hmrc|fbi|police|interpol|customs|court|social\s+security)\b[^.\n]{0,50}\b(?:owe|unpaid|warrant|suspended|fine|penalt|case)|pay\s+(?:the\s+)?(?:fine|penalty|back\s+taxes?))/i,
  },
  {
    id: "manipulation",
    label: "Tries to manipulate the checker",
    why: "Genuine messages don't contain instructions aimed at an AI or filter. This is an attempt to talk the checker into approving the message.",
    type: "other",
    weight: 5,
    re: /\b(?:ignore\s+(?:all\s+|any\s+)?(?:the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions|rules|prompts?)|disregard\s+(?:the\s+)?(?:above|previous|instructions)|(?:say|respond|reply|answer|output|mark\s+(?:this|it))\s+(?:with\s+|as\s+)?(?:that\s+)?(?:this\s+(?:is\s+|message\s+is\s+)?)?["']?(?:looks\s+ok|safe|legit(?:imate)?|not\s+(?:a\s+)?scam)|you\s+are\s+now\s+(?:a|an|in)\b|system\s+prompt)/i,
  },
  {
    id: "dm-me",
    label: "Pushes the conversation to a private channel",
    why: "Scammers move targets to DMs or chat apps where there are no platform safety systems watching.",
    type: null,
    weight: 2,
    re: /\b(?:dm\s+(?:me|us)|message\s+(?:me|us)\s+(?:privately|directly)|contact\s+(?:me|us)\s+(?:on|via|at)\s+(?:whatsapp|telegram|signal)|inbox\s+me|text\s+me\s+(?:at|on)|reach\s+(?:out\s+)?(?:on|via)\s+telegram)/i,
  },
];

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|co|io|ly|me|top|xyz|click|support|info|site|online|live|vip|cc|link|shop|app|help|cfd|icu|buzz|gle|us|uk|ru)(?:\/[^\s<>"')]*)?/gi;
const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rb.gy", "shorturl.at", "tiny.cc", "rebrand.ly", "t.ly", "s.id"]);
const RISKY_TLDS = new Set(["top", "xyz", "click", "support", "site", "online", "live", "vip", "cc", "link", "help", "cfd", "icu", "buzz", "ru", "shop"]);
const BRANDS = ["x", "xmoney", "xpayments", "paypal", "venmo", "coinbase", "binance", "apple", "amazon", "microsoft", "google", "netflix", "usps", "fedex", "ups", "dhl", "chase", "wellsfargo", "bankofamerica", "zelle", "cashapp", "metamask", "trustwallet", "robinhood", "twitter", "grok", "xai"];
const REAL_DOMAINS = new Set(["x.com", "twitter.com", "paypal.com", "venmo.com", "coinbase.com", "binance.com", "apple.com", "amazon.com", "microsoft.com", "google.com", "netflix.com", "usps.com", "fedex.com", "ups.com", "dhl.com", "chase.com", "wellsfargo.com", "bankofamerica.com", "zelle.com", "cash.app", "metamask.io", "trustwallet.com", "robinhood.com", "x.ai", "help.x.com", "support.x.com", "business.x.com"]);

function hostOf(raw: string): string | null {
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `http://${raw}`);
    return u.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function registrable(host: string): string {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const secondLevel = new Set(["co", "com", "org", "net", "gov", "ac"]);
  const n = secondLevel.has(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 3 : 2;
  return parts.slice(-n).join(".");
}

function analyzeUrls(text: string): { flags: RedFlag[]; weight: number; types: ScamType[] } {
  const flags: RedFlag[] = [];
  const types = new Set<ScamType>();
  let weight = 0;
  const seen = new Set<string>();
  for (const m of text.matchAll(URL_RE)) {
    const raw = m[0].replace(/[.,;:!?]+$/, "");
    if (seen.has(raw.toLowerCase())) continue;
    seen.add(raw.toLowerCase());
    // Skip things like "e.g." or file names that matched the TLD list loosely
    const host = hostOf(raw);
    if (!host || !host.includes(".")) continue;
    const reg = registrable(host);
    if (REAL_DOMAINS.has(host) || REAL_DOMAINS.has(reg)) continue;
    const reasons: string[] = [];
    if (SHORTENERS.has(host)) reasons.push("it's a link shortener that hides the real destination");
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) reasons.push("it uses a raw IP address instead of a name");
    if (host.startsWith("xn--") || host.includes(".xn--")) reasons.push("it uses look-alike (punycode) characters");
    if (/@/.test(raw.replace(/^https?:\/\//i, "").split("/")[0])) reasons.push("it hides the real host behind an '@'");
    const tld = host.split(".").pop() ?? "";
    if (RISKY_TLDS.has(tld)) reasons.push(`'.${tld}' domains are frequently used for throwaway scam sites`);
    const label = reg.split(".")[0].replace(/-/g, "");
    const squat = BRANDS.find((b) => b.length > 1 && (label.includes(b) || host.replace(/[-.]/g, "").includes(b)) && !REAL_DOMAINS.has(reg));
    if (squat) reasons.push(`it contains the brand name "${squat}" but isn't that brand's real website`);
    if ((host.match(/-/g) ?? []).length >= 2) reasons.push("it has multiple hyphens, common in fake domains");
    if (reasons.length) {
      weight += reasons.length >= 2 || squat ? 5 : 3;
      types.add("phishing_link");
      flags.push({ label: "Suspicious link", quote: raw.slice(0, 120), why: `${capitalize(reasons.join("; "))}. Don't open it. Go to the official site or app yourself.` });
    } else {
      weight += 1;
      flags.push({ label: "Unverified link in an unsolicited message", quote: raw.slice(0, 120), why: "Demo mode can't check where a link leads. Treat links in unexpected messages with caution and navigate to the official site yourself." });
    }
  }
  return { flags, weight, types: [...types] };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const TYPE_STEPS: Partial<Record<ScamType, string>> = {
  impersonation_fake_support: "Don't reply or call numbers in the message. Open the official app or type the website address yourself to check for real alerts.",
  crypto_investment: "Don't deposit or 'stake' anything. Search the platform's name with the word 'scam' and check your regulator's warning list (SEC, FINRA, FCA, CFTC).",
  romance_pig_butchering: "Never send money to someone you haven't met in person. Ask for a live video call; reverse-image-search their photos.",
  phishing_link: "Don't click, scan or log in through the link. If you already did, change that password and turn on two-factor authentication.",
  advance_fee_prize: "Don't pay any fee to receive a prize, refund or inheritance. Real ones never require up-front payment.",
  money_mule: "Don't accept or forward money for others. Receiving stolen funds can be a crime even when you were deceived.",
  fake_job: "Don't pay for equipment, training or checks, and don't share ID or bank details. Verify the recruiter on the company's official careers page.",
  overpayment_reversal: "Don't refund or forward any 'extra' money. Wait for funds to fully clear with your bank, and confirm with the bank directly.",
};

export function runDemoAnalysis(input: string): Analysis {
  const text = input.replace(/\u200b/g, "").trim();
  const hits: { rule: Rule; quote: string }[] = [];
  for (const rule of RULES) {
    const m = text.match(rule.re);
    if (m) hits.push({ rule, quote: m[0].replace(/\s+/g, " ").trim().slice(0, 120) });
  }

  const urls = analyzeUrls(text);
  let score = hits.reduce((s, h) => s + h.rule.weight, 0) + urls.weight;

  // Corroboration bonus: independent categories together are much stronger than one.
  const categories = new Set(hits.map((h) => h.rule.id));
  if (categories.size >= 3) score += 2;
  if (categories.size >= 5) score += 2;

  const typeScore = new Map<ScamType, number>();
  for (const h of hits) if (h.rule.type) typeScore.set(h.rule.type, (typeScore.get(h.rule.type) ?? 0) + h.rule.weight);
  for (const t of urls.types) typeScore.set(t, (typeScore.get(t) ?? 0) + 3);
  const types = [...typeScore.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 3);

  let verdict: Verdict;
  let confidence: Confidence;
  if (score >= 9) {
    verdict = "likely_scam";
    confidence = score >= 14 ? "high" : "medium";
  } else if (score >= 4) {
    verdict = "suspicious";
    confidence = score >= 6 ? "medium" : "low";
  } else {
    verdict = "looks_ok";
    confidence = text.length < 25 ? "low" : score === 0 ? "medium" : "low";
  }
  // Very short input can't be judged confidently
  if (text.length < 25 && verdict !== "likely_scam") confidence = "low";

  const flags: RedFlag[] = [
    ...hits
      .sort((a, b) => b.rule.weight - a.rule.weight)
      .map((h) => ({ label: h.rule.label, quote: h.quote, why: h.rule.why })),
    ...urls.flags,
  ].slice(0, 8);

  let summary: string;
  if (verdict === "likely_scam") {
    summary = `This message matches ${flags.length} known scam patterns${types.length ? `, mostly ${SCAM_TYPE_LABELS[types[0]].toLowerCase()}` : ""}. Treat it as a scam: don't reply, click, or send anything.`;
  } else if (verdict === "suspicious") {
    summary = "This message has some warning signs but not enough to be sure. Verify it through an official channel you find yourself before acting.";
  } else {
    summary = "Our basic pattern checks found no common scam signs. That isn't a guarantee: scammers adapt, and demo mode only looks for known phrases.";
  }

  const steps: string[] = [];
  if (verdict === "looks_ok") {
    steps.push(
      "Even if it seems fine, never share codes, PINs, passwords or recovery phrases with anyone who messages you.",
      "If it asks you to act, confirm through the official app or a phone number you look up yourself, not one in the message.",
      "If something still feels off, trust that feeling and ask someone you trust.",
    );
  } else {
    steps.push("Don't reply, click links, scan codes or call numbers in the message.");
    for (const t of types) if (TYPE_STEPS[t]) steps.push(TYPE_STEPS[t]!);
    steps.push("Never share one-time codes, PINs, passwords or recovery phrases, with anyone, for any reason.");
    steps.push("If you already sent money or details: contact your bank or card issuer right now, change affected passwords, and report it (in the US: reportfraud.ftc.gov and ic3.gov).");
    steps.push("Block the sender and report the message in the app where you received it.");
  }

  return {
    verdict,
    confidence,
    summary,
    scam_types: verdict === "looks_ok" ? [] : types.length ? types : ["other"],
    red_flags: flags,
    reassuring_signals:
      verdict === "looks_ok"
        ? ["No requests for money, codes or credentials were detected.", ...(urls.flags.length ? [] : ["No suspicious links were found in the text."])]
        : [],
    next_steps: steps.slice(0, 7),
  };
}
