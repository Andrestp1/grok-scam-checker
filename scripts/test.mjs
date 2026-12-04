// End-to-end API tests. Requires `npm run build` first.
// Spawns: (1) a mock xAI server, (2) the app in demo mode, (3) the app pointed at the mock.
import { spawn } from "node:child_process";
import http from "node:http";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";
// Use the real shipped example messages so the tests cover what visitors click.
const src = readFileSync(new URL("../lib/examples.ts", import.meta.url), "utf8");
const grab = (id) => src.split(`id: "${id}"`)[1].match(/text: `([\s\S]*?)`,/)[1];
const EX = { xmoney: grab("x-money"), pig: grab("pig-butchering"), mule: grab("mule"), over: grab("overpayment"), pkg: grab("package"), ok: grab("legit") };

let mockMode = "good";
const mock = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    if (req.headers.authorization !== "Bearer test-key") { res.writeHead(401).end("{}"); return; }
    const payload = JSON.parse(body);
    assert.equal(payload.response_format.type, "json_schema");
    assert.equal(payload.response_format.json_schema.strict, true);
    if (mockMode === "500") { res.writeHead(500).end("boom"); return; }
    if (mockMode === "badjson") { res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: "not json" } }] })); return; }
    if (mockMode === "hang") return;
    const out = {
      verdict: "likely_scam", confidence: "high", summary: "This message impersonates support.",
      scam_types: ["impersonation_fake_support", "bogus_type"],
      red_flags: [
        { label: "Asks for code", quote: "reply with the 6-digit security code", why: "Never share codes." },
        { label: "Hallucinated", quote: "this phrase is not in the message", why: "x" },
      ],
      reassuring_signals: [], next_steps: ["Don't reply."],
    };
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }] }));
  });
}).listen(4010);

function start(port, env) {
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, ...env }, stdio: "ignore" });
  return p;
}
const demoEnv = { XAI_API_KEY: "" };
const apps = [start(3100, demoEnv), start(3101, { XAI_API_KEY: "test-key", XAI_BASE_URL: "http://localhost:4010/v1" }), start(3102, { XAI_API_KEY: "wrong", XAI_BASE_URL: "http://localhost:4010/v1" })];
const cleanup = () => { apps.forEach((a) => a.kill()); mock.close(); };

async function waitUp(port) {
  for (let i = 0; i < 60; i++) {
    try { await fetch(`http://localhost:${port}/api/analyze`); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error("server did not start " + port);
}
const post = (port, body) => fetch(`http://localhost:${port}/api/analyze`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.0." + Math.floor(Math.random() * 255) + ".1" }, body: JSON.stringify(body) });

let pass = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log("  ok  ", name); } catch (e) { console.log("  FAIL", name, "\n", e.message); process.exitCode = 1; } };

try {
  await Promise.all([waitUp(3100), waitUp(3101), waitUp(3102)]);
  console.log("Demo mode");
  await t("GET reports demo mode", async () => assert.equal((await (await fetch("http://localhost:3100/api/analyze")).json()).mode, "demo"));
  for (const [k, want] of [["xmoney", "likely_scam"], ["pig", "likely_scam"], ["mule", "likely_scam"], ["over", "likely_scam"], ["pkg", "likely_scam"], ["ok", "looks_ok"]]) {
    await t(`${k} -> ${want}`, async () => {
      const r = await (await post(3100, { message: EX[k] })).json();
      assert.equal(r.mode, "demo"); assert.equal(r.verdict, want, JSON.stringify(r, null, 1));
      if (want !== "looks_ok") { assert.ok(r.red_flags.length >= 2); assert.ok(r.red_flags.some((f) => f.quote && EX[k].toLowerCase().includes(f.quote.toLowerCase()))); }
    });
  }
  await t("types sensible", async () => {
    assert.equal((await (await post(3100, { message: EX.mule })).json()).scam_types[0], "money_mule");
    assert.equal((await (await post(3100, { message: EX.over })).json()).scam_types[0], "overpayment_reversal");
    assert.ok((await (await post(3100, { message: EX.pig })).json()).scam_types.some((x) => x === "romance_pig_butchering" || x === "crypto_investment"));
  });
  await t("real x.com link not flagged as suspicious", async () => {
    const r = await (await post(3100, { message: "See our help center: https://help.x.com/en/safety-and-security for tips." })).json();
    assert.equal(r.verdict, "looks_ok");
  });
  await t("empty -> 400", async () => assert.equal((await post(3100, { message: "  " })).status, 400));
  await t("bad json -> 400", async () => assert.equal((await fetch("http://localhost:3100/api/analyze", { method: "POST", body: "{" })).status, 400));
  await t("too long -> 413", async () => assert.equal((await post(3100, { message: "a".repeat(4001) })).status, 413));

  console.log("Grok path (mock xAI)");
  await t("GET reports grok mode", async () => assert.equal((await (await fetch("http://localhost:3101/api/analyze")).json()).mode, "grok"));
  await t("valid response sanitized (bad enum + hallucinated quote removed)", async () => {
    mockMode = "good";
    const r = await (await post(3101, { message: EX.xmoney })).json();
    assert.equal(r.mode, "grok"); assert.equal(r.verdict, "likely_scam");
    assert.deepEqual(r.scam_types, ["impersonation_fake_support"]);
    assert.equal(r.red_flags[0].quote, "reply with the 6-digit security code");
    assert.equal(r.red_flags[1].quote, "");
  });
  await t("upstream 500 -> 502 + demoAvailable, no leak", async () => {
    mockMode = "500"; const res = await post(3101, { message: EX.xmoney }); const j = await res.json();
    assert.equal(res.status, 502); assert.equal(j.demoAvailable, true); assert.ok(!JSON.stringify(j).includes("boom"));
  });
  await t("malformed model JSON -> 502", async () => { mockMode = "badjson"; assert.equal((await post(3101, { message: EX.xmoney })).status, 502); });
  await t("bad key -> 502 with helpful message", async () => { const j = await (await post(3102, { message: EX.xmoney })).json(); assert.match(j.error, /XAI_API_KEY/); });
  await t("demo:true forces demo even with key", async () => { mockMode = "500"; const j = await (await post(3101, { message: EX.xmoney, demo: true })).json(); assert.equal(j.mode, "demo"); });
  await t("rate limit -> 429", async () => {
    let last; for (let i = 0; i < 22; i++) last = await fetch("http://localhost:3100/api/analyze", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "9.9.9.9" }, body: JSON.stringify({ message: EX.ok }) });
    assert.equal(last.status, 429); assert.ok(last.headers.get("retry-after"));
  });
  console.log(`\n${pass} passed${process.exitCode ? ", with failures" : ""}`);
} finally { cleanup(); }
