// Drives the built application in a real browser. Needs `npm run build` first, and Playwright (`npm i -g playwright`).
// Uses a throwaway embedded database, or the empty PostgreSQL database named in E2E_DATABASE_URL.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { randomBytes, scryptSync } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const PORT = Number(process.env.E2E_PORT ?? 3411), BASE = `http://localhost:${PORT}`, PASS = "correct horse battery";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "atelier-e2e-"));
const shots = process.env.E2E_SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });

// A stand-in for the AI service: checks what the app sends and returns a fixed analysis.
const ANALYSIS = { verdict: "contains_errors", summary: "One case error.", impression: "Educated, slightly foreign.", correction: "Дякую вам за допомогу.",
  issues: [{ excerpt: "Дякую вас", category: "interference", pattern: "дякувати + dative", correction: "Дякую вам", explanation: "Dative, not accusative.", interference_from: "ru" }],
  alternatives: [{ register: "casual", text: "Дякую!", note: "Among friends." }], useful: [{ term: "щиро дякую", definition: "дуже дякую", translation: "thank you sincerely", register: "neutral", example: "Щиро дякую за підтримку.", cue: "Thank someone warmly." }] };
let aiMode = "ok", aiRequest = null;
const ai = createServer((req, res) => {
  let body = "";
  req.on("data", (d) => (body += d)).on("end", () => {
    aiRequest = { body: JSON.parse(body), headers: req.headers };
    if (aiMode === "auth") { res.writeHead(401, { "content-type": "application/json" }); return res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "bad key" } })); }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: aiMode === "refusal" ? "refusal" : "end_turn", stop_sequence: null, content: [{ type: "text", text: JSON.stringify(ANALYSIS) }], usage: { input_tokens: 1000, output_tokens: 500 } }));
  });
}).listen(PORT + 1);

const salt = randomBytes(16).toString("hex");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: { ...process.env, DATABASE_URL: process.env.E2E_DATABASE_URL ?? "", PGLITE_DIR: path.join(tmp, "pg"), 
    // E2E_HOSTED=1 configures the app the way the one-click deployment does: a passphrase and nothing else.
    ...(process.env.E2E_HOSTED ? { ATELIER_PASSPHRASE: PASS, ATELIER_PASSPHRASE_HASH: "", ATELIER_SESSION_SECRET: "", DATABASE_URL_UNPOOLED: process.env.E2E_DATABASE_URL }
      : { ATELIER_PASSPHRASE_HASH: `${salt}:${scryptSync(PASS, salt, 64).toString("hex")}`, ATELIER_SESSION_SECRET: "e".repeat(64) }),
    ANTHROPIC_API_KEY: "test-key", ANTHROPIC_BASE_URL: `http://localhost:${PORT + 1}`, NO_PROXY: "localhost", no_proxy: "localhost", AI_MODEL: "", AI_MODEL_EXPRESSION: "", AI_MONTHLY_BUDGET_USD: "10" },
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
server.stdout.on("data", (d) => (log += d)); server.stderr.on("data", (d) => (log += d));
const done = async (code) => { server.kill(); ai.close(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(code); };

const browser = await chromium.launch();
let page;
const step = async (name, fn) => { const t = Date.now(); await fn(); console.log(`ok  ${name} (${Date.now() - t} ms)`); };
try {
  for (let i = 0; ; i++) { try { await fetch(`${BASE}/sign-in`); break; } catch { if (i > 60) throw new Error("server did not start"); await new Promise((r) => setTimeout(r, 250)); } }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: "America/Chicago" });
  context.setDefaultTimeout(10_000);
  page = await context.newPage();
  const problems = [];
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  const go = (p) => page.goto(BASE + p, { waitUntil: "networkidle" });
  const main = () => page.locator("main").innerText();
  const shot = async (n, p = page) => shots && p.screenshot({ path: path.join(shots, `${n}.png`), fullPage: true });

  await step("private pages and export are closed without a session", async () => {
    for (const p of ["/", "/library", "/settings", "/progress/archive"]) { await go(p); assert.equal(new URL(page.url()).pathname, "/sign-in"); }
    assert.equal((await fetch(`${BASE}/api/export`)).status, 401);
    const forged = await fetch(`${BASE}/api/export`, { headers: { cookie: `atelier_session=${Date.now() + 1e9}.x.y` } });
    assert.equal(forged.status, 401);
  });
  await step("sign-in rejects a wrong passphrase and accepts the right one", async () => {
    await page.fill("input[name=passphrase]", "not this one");
    await page.click("text=Enter");
    await page.getByText("That is not the passphrase.").waitFor();
    await shot("sign-in");
    await page.fill("input[name=passphrase]", PASS);
    await page.click("text=Enter");
    await page.getByText("Programme").waitFor();
  });
  await step("time zone is learned; plan length changes and blocks are recorded", async () => {
    await go("/settings");
    assert.equal(await page.inputValue("select[name=timezone]"), "America/Chicago");
    await go("/");
    await page.getByRole("button", { name: "90 min", exact: true }).click();
    await page.getByText("0 of 90 minutes done").waitFor();
    const manual = page.locator(".programme > li").filter({ hasNot: page.locator("a[href*='laboratory/writing'], a[href*='laboratory/contrast'], a[href*='review']") }).first();
    await manual.getByRole("button", { name: "Mark as done" }).click();
    await page.getByLabel("Minutes spent").fill("17");
    await page.getByRole("button", { name: "Record" }).click();
    await page.getByText("Done", { exact: true }).waitFor();
    await page.getByRole("button", { name: "30 min", exact: true }).click();
    await page.getByText(/of 30 minutes done/).waitFor();
    assert.equal(await page.getByText("Done", { exact: true }).count(), 1, "finished work survives a new plan");
    await go("/progress");
    assert.match(await main(), /17 min/);
    await go("/");
    await page.getByRole("button", { name: "Reopen" }).click();
    await page.getByText(/^0 of 30 minutes done/).waitFor();
    await go("/progress");
    assert.match(await main(), /No time recorded yet/);
  });
  await step("lexicon: add, validate, deduplicate, bulk, search", async () => {
    await go("/library/add");
    const form = page.locator("form").first();
    await form.locator("[name=term]").fill("дати раду");
    await form.locator("[name=language]").selectOption("uk");
    await form.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByText("Give a translation or a definition").waitFor();
    assert.equal(await form.locator("[name=term]").inputValue(), "дати раду", "input is kept after an error");
    await form.locator("[name=translation]").fill("to cope");
    await form.locator("[name=examples]").fill("Ми дамо собі раду.");
    await form.locator("[name=known]").check();
    await form.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByText("“дати раду” added.").waitFor();
    const list = page.locator("form").nth(1);
    await list.locator("[name=language]").selectOption("fr");
    await list.locator("[name=list]").fill("dès lors ; from then on\nbroken line");
    await list.getByRole("button").click();
    await page.getByText("Line 2 needs an expression").waitFor();
    await list.locator("[name=list]").fill("dès lors ; from then on ; Dès lors, tout changea.\nDès lors ; duplicate\nmettre en œuvre ; to implement");
    await list.getByRole("button").click();
    await page.getByText("2 added, 1 already present.").waitFor();
    for (const name of ["Spanish", "French"]) {
      const row = page.locator("li", { hasText: name });
      await row.getByRole("button").click();
      await row.getByText("Added", { exact: true }).waitFor();
    }
    await go("/library?q=cope");
    assert.match(await main(), /1 expression\b/);
    await go("/library?lang=pl");
    assert.match(await main(), /Nothing matches/);
    await go("/library"); await shot("library");
  });
  await step("review: a whole session, with the target hidden before production", async () => {
    await go("/library/review");
    let seen = 0, produced = 0, failed = false;
    while (!(await page.getByText("Session complete").isVisible())) {
      if (await page.getByRole("button", { name: "Show the meaning" }).isVisible()) {
        if (!seen) await shot("review-recognition");
        await page.getByRole("button", { name: "Show the meaning" }).click();
        await page.keyboard.press("3");
      } else if (await page.getByText("How do you say this in").isVisible()) {
        const text = await main();
        assert.ok(!/дати раду/.test(text), "target must be hidden");
        await page.locator("main input").fill("дати раду");
        await shot("review-recall");
        await page.keyboard.press("Enter");
        await page.getByText("Exactly right.").waitFor();
        await page.getByRole("button", { name: /Failed/ }).click();
        produced++; failed = true;
      } else if (await page.getByRole("button", { name: "Continue" }).isVisible()) await page.getByRole("button", { name: "Continue" }).click();
      if (++seen > 60) throw new Error("review never ends");
      await page.waitForTimeout(120);
      if (failed && await page.getByText("second look").isVisible()) { await page.locator("main input").fill("x"); await page.keyboard.press("Enter"); await page.getByRole("button", { name: "Continue" }).click(); failed = false; }
    }
    assert.equal(produced, 1);
    assert.match(await main(), /You understood 10 of 10\.\s+You produced 0 of 1/);
    await go("/progress");
    assert.match(await main(), /100% of/); assert.match(await main(), /0% of 1/);
  });
  await step("contrastive drill records interference", async () => {
    await go("/laboratory/contrast?lang=fr");
    for (let i = 0; i < 8; i++) {
      await page.locator(".options .button").first().click();
      if (i === 0) await shot("drill");
      await page.getByRole("button", { name: "Continue" }).click();
    }
    await page.getByRole("heading", { name: /\d of 8 right/ }).waitFor();
  });
  await step("writing: draft survives a reload, sample is measured, use is confirmed", async () => {
    await go("/laboratory/writing?lang=fr&task=b-argument");
    await page.locator("main textarea").fill("Trop court.");
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByText("Write at least twenty words").waitFor();
    const text = "La reconstruction est un enjeu de taille pour le pays, et dès lors il faut choisir. " + "Je crois que les villes changent toujours, même quand nous prétendons les conserver telles qu'elles étaient avant la guerre. ".repeat(3);
    await page.locator("main textarea").fill(text);
    await page.waitForTimeout(300);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.locator("main textarea").inputValue(), text);
    await shot("writing");
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByText("Did you use these expressions?").waitFor();
    await page.locator("label", { hasText: "enjeu de taille" }).locator("input").check();
    await page.getByRole("button", { name: "Confirm" }).click();
    await page.getByText("Recorded in your lexicon.").waitFor();
    await go("/library?q=enjeu%20de%20taille");
    await page.getByRole("link", { name: "un enjeu de taille" }).click();
    await page.getByText("Used unprompted succeeded").waitFor();
    await go("/laboratory/writing?lang=fr&task=b-argument");
    await page.getByText("You have written to this task before").waitFor();
    await page.locator("main textarea").fill(text + " Finalement, tout dépend du temps.");
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByText("Filed in your archive").waitFor();
    await go("/progress/archive?lang=fr&task=b-argument");
    assert.equal(await page.locator("article").count(), 2);
    await shot("archive");
  });
  await step("reading room: capture a phrase with its sentence", async () => {
    await go("/library/texts?lang=es");
    await page.fill("[name=title]", "Prueba <script>");
    await page.fill("[name=sourceUrl]", "javascript:alert(1)");
    await page.fill("[name=body]", "Primera frase. A raíz de la crisis cambió todo.\n\nOtro párrafo.");
    await page.evaluate(() => document.querySelector("[name=sourceUrl]").setAttribute("type", "text"));
    await page.getByRole("button", { name: "Open it" }).click();
    await page.getByText("The link must begin with http").waitFor();
    await page.fill("[name=sourceUrl]", "https://example.com/a");
    await page.getByRole("button", { name: "Open it" }).click();
    await page.getByRole("heading", { name: "Prueba <script>" }).waitFor();
    await page.locator("mark", { hasText: /A raíz de/i }).click();
    await page.locator(".capture").getByText("as a result of").waitFor();
    await page.getByRole("button", { name: "Close" }).click();
    await page.evaluate(() => { const p = document.querySelectorAll("[data-paragraph]")[1].firstChild.firstChild; const r = document.createRange(); r.setStart(p, 0); r.setEnd(p, 12); getSelection().removeAllRanges(); getSelection().addRange(r); });
    await page.getByRole("button", { name: /Add “Otro párrafo”/ }).click();
    await page.locator(".capture [name=translation]").fill("another paragraph");
    await shot("reader");
    await page.locator(".capture").getByRole("button", { name: "Add to lexicon" }).click();
    await page.getByText("“Otro párrafo” added.").waitFor();
    await page.getByRole("button", { name: "Record as read" }).click();
    await page.getByText(/You met 2 of your expressions/).waitFor();
  });
  await step("conversation note, immersion log, assessment and milestone", async () => {
    await go("/conversation");
    await page.fill("[name=intended]", "It slipped my mind");
    await page.check("[name=learn]");
    await page.getByRole("button", { name: "Note it" }).click();
    await page.getByText("fill in the better way").waitFor();
    await page.fill("[name=better]", "вилетіло з голови");
    await page.getByRole("button", { name: "Note it" }).click();
    await page.getByText("queued for production practice").waitFor();
    await go("/immersion?lang=fr");
    await page.fill("[name=title]", "Une émission"); await page.fill("[name=minutes]", "25"); await page.fill("[name=comprehension]", "70");
    await page.getByRole("button", { name: "Record", exact: true }).click();
    await page.getByText("followed about 70%").waitFor();
    await go("/languages/fr");
    assert.match(await main(), /25 minutes logged; followed 70%/);
    await page.getByText("Record a new assessment").click();
    await page.fill("[name=level]", "B2"); await page.getByRole("button", { name: "Record", exact: true }).click();
    await page.getByText("Earlier assessments are kept").waitFor();
    await page.fill("[name=title]", "DELF B2"); await page.fill("[name=day]", "2031-06-01"); await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByText("DELF B2, 1 June 2031").waitFor();
    await shot("language");
  });
  await step("expression laboratory: request, evidence, and honest failures", async () => {
    await go("/laboratory/expression?lang=uk");
    await page.fill("textarea[name=text]", "Дякую вас за допомогу");
    await page.getByRole("button", { name: "Examine" }).click();
    await page.getByText("How you come across.").waitFor();
    await shot("expression");
    assert.equal(aiRequest.body.output_config.format.type, "json_schema");
    assert.equal(aiRequest.headers.authorization ?? aiRequest.headers["x-api-key"], "Bearer test-key");
    assert.ok(JSON.stringify(aiRequest.body).length < 20_000, "requests stay small");
    await page.getByRole("button", { name: "Add to lexicon" }).click();
    await page.getByText("“щиро дякую” added.").waitFor();
    await go("/library?q=sincerely"); assert.match(await main(), /щиро дякую/);
    await go("/progress?lang=uk"); assert.match(await main(), /дякувати \+ dative/); assert.match(await main(), /From an AI model/);
    aiMode = "auth"; await go("/laboratory/expression?lang=uk"); await page.fill("textarea[name=text]", "Привіт"); await page.getByRole("button", { name: "Examine" }).click(); await page.getByText("The API key was rejected").waitFor();
    aiMode = "refusal"; await page.getByRole("button", { name: "Examine" }).click(); await page.getByText("The model declined").waitFor();
    assert.match(await main(), /\$0\.03 of \$10/);
  });
  await step("backup: export, change, restore", async () => {
    const file = path.join(tmp, "backup.json");
    await go("/settings");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("text=Download a backup")]);
    await dl.saveAs(file);
    const raw = fs.readFileSync(file, "utf8");
    assert.ok(!raw.includes("test-key") && !raw.includes(salt), "no secrets in backups");
    await go("/library?q=cope"); await page.getByRole("link", { name: "дати раду" }).click(); await page.getByRole("button", { name: "Retire this expression" }).click(); await page.getByRole("button", { name: "Yes" }).click(); await page.waitForURL("**/library");
    await go("/library?q=cope"); assert.match(await main(), /Nothing matches/);
    await go("/settings"); await page.getByText("Restore from a backup").click();
    await page.setInputFiles("[name=file]", file); await page.fill("[name=confirm]", "yes"); await page.click("text=Replace everything"); await page.getByText("Type REPLACE to confirm.").waitFor();
    await page.fill("[name=confirm]", "REPLACE"); await page.click("text=Replace everything"); await page.getByText(/records restored/).waitFor();
    await go("/library?q=cope"); assert.match(await main(), /дати раду/);
  });
  await step("settings validate and persist", async () => {
    await go("/settings");
    for (const l of ["es", "fr", "uk", "ru", "pl"]) await page.fill(`[name=priority_${l}]`, "0");
    await page.click("text=Save settings"); await page.getByText("At least one language needs a priority").waitFor();
    await page.fill("[name=priority_uk]", "60"); await page.fill("[name=priority_fr]", "40"); await page.click("text=Save settings"); await page.getByText("Saved. The change").waitFor();
    await page.reload({ waitUntil: "networkidle" }); assert.equal(await page.inputValue("[name=priority_uk]"), "60");
    await go("/"); await page.getByRole("button", { name: "60 min", exact: true }).click(); await page.getByText("of 60 minutes done").waitFor(); assert.ok(!/Spanish:/.test(await main()));
    await shot("today");
    await go("/progress"); await shot("progress");
  });
  await step("every page on iPhone: no sideways scrolling, no errors", async () => {
    const phone = await browser.newContext({ ...devices["iPhone 13"], storageState: await context.storageState(), colorScheme: "dark" });
    const open = async () => { const x = await phone.newPage(); x.on("pageerror", (e) => problems.push(String(e))); return x; };
    await go("/library"); const item = await page.locator("main .list a").first().getAttribute("href");
    await go("/library/texts"); const text = await page.locator("main .list a").first().getAttribute("href");
    const urls = ["/", "/languages", "/languages/fr", "/conversation", "/immersion", "/laboratory", "/laboratory/writing", "/laboratory/contrast", "/laboratory/expression", "/library", "/library/add", "/library/review", item, "/library/texts", text, "/progress", "/progress/archive?lang=fr", "/settings"];
    await Promise.all([0, 1, 2].map(async (n) => {
      const p = await open();
      for (const u of urls.filter((_, i) => i % 3 === n)) {
        await p.goto(BASE + u, { waitUntil: "load" });
        await p.locator("h1").first().waitFor({ state: "attached" });
        const [w, c] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        assert.ok(w <= c, `${u} is ${w}px wide on a ${c}px screen`);
        assert.equal(await p.locator("h1").count(), 1, `${u} needs one h1`);
        if (shots) await p.screenshot({ path: path.join(shots, `phone${u.replace(/\W+/g, "-").slice(0, 30)}.png`) });
      }
    }));
    const p = await open(); await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: "More" }).click();
    await p.locator(".sheet").getByText("Immersion").click(); await p.waitForURL("**/immersion");
    await phone.close();
  });
  await step("an expired session returns to sign-in, and unknown pages say so", async () => {
    await go("/library/nothing"); await page.getByText("Not in the collection").waitFor();
    await go("/conversation"); await context.clearCookies();
    await page.fill("[name=intended]", "x"); await page.getByRole("button", { name: "Note it" }).click(); await page.waitForURL("**/sign-in");
  });
  await step("repeated wrong passphrases are throttled", async () => {
    for (let i = 0; i < 11; i++) { await page.fill("input[name=passphrase]", `wrong ${i}`); await page.click("text=Enter"); await page.waitForTimeout(250); }
    await page.getByText("Too many failed attempts").waitFor();
  });
  const real = problems.filter((p) => !/404 \(Not Found\)/.test(p));
  assert.deepEqual(real, [], "browser console must be clean");
  assert.ok(!/unhandled|TypeError/i.test(log), log);
  console.log("\nAll end-to-end checks passed.");
  await browser.close(); await done(0);
} catch (e) {
  console.error("\nFAILED:", e.message, "\nPage:", page?.url());
  if (page) { console.error((await page.locator("body").innerText().catch(() => "")).slice(0, 1200)); if (shots) await page.screenshot({ path: path.join(shots, "failure.png") }).catch(() => {}); }
  console.error("\nServer log:", log.slice(-2500));
  await browser.close(); await done(1);
}
