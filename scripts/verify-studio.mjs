import { chromium, request } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const api = await request.newContext({ baseURL });
const settingsResponse = await api.get("/api/settings");
assert(settingsResponse.ok(), "Settings API must be healthy");
const originalSettings = (await settingsResponse.json()).settings;
const originalDocuments = (await (await api.get("/api/documents")).json()).documents;
const createdIds = [];
await mkdir(".artifacts", { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const themes = [["literary", "Literary Chic"], ["terminal", "Digital Terminal"], ["frutiger", "Aqua Lab"], ["metro", "Frutiger Metro"]];
const sample = '<h2>The shape of a second draft</h2><p>Every draft leaves a little of itself behind. The words change, but something of their first rhythm remains.</p><p>A window is open. On the table, a pencil and a sheet of paper wait in the afternoon light. There is no hurry to make the sentence perfect.</p><blockquote><p>Keep what sings. Let the rest become a quieter layer.</p></blockquote><p><strong>Notes for the next pass</strong></p><ul><li><p>Begin with an image.</p></li><li><p>Leave a little room for the unexpected.</p></li></ul><hr><p>A new line. A different way of seeing.</p>';

async function settle() {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

try {
  await api.patch("/api/settings", { data: { aspectRatio: "16:10", theme: "literary" } });
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await settle();
  for (const [theme, label] of themes) {
    await page.getByRole("button", { name: `Use ${label}`, exact: true }).click();
    await page.waitForFunction((value) => document.documentElement.dataset.theme === value, theme);
    await settle();
    await page.screenshot({ path: `.artifacts/home-${theme}.png` });
    assert(await page.getByRole("button", { name: "New File", exact: true }).isVisible());
    assert(await page.getByRole("button", { name: "Import File", exact: true }).isVisible());
    assert(await page.getByRole("link", { name: "Download Windows installer", exact: true }).isVisible());
    console.log(`PASS ${label}: library rendering, theme switch and installer link`);
  }

  const created = await api.post("/api/documents", { data: {
    title: "[Browser regression] A work in progress",
    inactiveContent: sample,
    activeContent: sample,
    activeFont: "Newsreader",
    inactiveFont: "Newsreader",
    onionAlignment: "perfect",
  } });
  assert(created.ok());
  const doc = (await created.json()).document;
  createdIds.push(doc.id);

  for (const [theme, label] of themes) {
    await api.patch("/api/settings", { data: { theme } });
    await page.goto(`${baseURL}/editor/${doc.id}`, { waitUntil: "networkidle" });
    await page.locator('[data-testid="active-editor-layer"] .ProseMirror').waitFor();
    await settle();
    const source = page.locator('[data-testid="inactive-editor-layer"] .ProseMirror');
    const ghost = page.getByTestId("onion-ghost-layer");
    const slider = page.getByTestId("ghost-softness-slider");
    assert.equal(await source.getAttribute("contenteditable"), "false");
    await slider.focus();
    await slider.press("Home");
    await page.waitForFunction(() => document.querySelector('[data-testid="onion-ghost-layer"]')?.getAttribute("data-softness") === "0");
    await page.waitForTimeout(250);
    const beforeSource = await source.evaluate((el) => ({ color: getComputedStyle(el).color, opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).filter, text: el.textContent }));
    const beforeGhost = await ghost.evaluate((el) => ({ opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).filter }));
    const sourceImageBefore = await source.screenshot();
    await slider.press("End");
    await page.waitForFunction(() => document.querySelector('[data-testid="onion-ghost-layer"]')?.getAttribute("data-softness") === "100");
    await page.waitForTimeout(250);
    const afterSource = await source.evaluate((el) => ({ color: getComputedStyle(el).color, opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).filter, text: el.textContent }));
    const afterGhost = await ghost.evaluate((el) => ({ opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).filter }));
    const sourceImageAfter = await source.screenshot();
    assert.deepEqual(beforeSource, afterSource, `${label}: reference styles and content cannot change with softness`);
    assert.equal(afterSource.opacity, "1");
    assert.equal(afterSource.filter, "none");
    assert(sourceImageBefore.equals(sourceImageAfter), `${label}: reference must be pixel-identical at softness 0 and 100`);
    assert(Number(afterGhost.opacity) < Number(beforeGhost.opacity), `${label}: only the ghost fades`);
    assert.notEqual(afterGhost.filter, beforeGhost.filter, `${label}: only the ghost blurs`);
    assert.equal(await ghost.evaluate((el) => getComputedStyle(el).pointerEvents), "none");
    assert(await ghost.evaluate((el) => el.inert));
    await slider.press("Home");
    await page.waitForTimeout(200);
    const alignment = await page.evaluate(() => {
      const ghost = document.querySelector('[data-testid="onion-ghost-layer"]');
      const active = document.querySelector('[data-testid="active-editor-layer"] .ProseMirror');
      const g = [...ghost.querySelectorAll('h2,p,hr')].map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
      const a = [...active.querySelectorAll('h2,p,hr')].map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
      return { g, a };
    });
    assert.equal(alignment.g.length, alignment.a.length);
    for (let index = 0; index < alignment.g.length; index++) {
      alignment.g[index].forEach((value, axis) => assert(Math.abs(value - alignment.a[index][axis]) < 1, `Perfect alignment differs at block ${index}, axis ${axis}: ${value} / ${alignment.a[index][axis]}`));
    }
    await slider.press("ArrowRight");
    await slider.press("ArrowRight");
    await page.waitForTimeout(900);
    await page.screenshot({ path: `.artifacts/editor-${theme}.png` });
    console.log(`PASS ${label}: source pixel-identical at 0–100 softness, ghost changes independently; Perfect alignment exact`);
  }

  const source = page.locator('[data-testid="inactive-editor-layer"] .ProseMirror');
  const active = page.locator('[data-testid="active-editor-layer"] .ProseMirror');
  await source.locator("p").first().dblclick();
  await page.waitForFunction(() => document.querySelector('[data-testid="inactive-editor-layer"] .ProseMirror')?.getAttribute("contenteditable") === "true");
  await source.fill("Reference text remains crisp at every softness setting.");
  await page.waitForFunction(() => document.querySelector('[data-testid="onion-ghost-layer"]')?.textContent.includes("Reference text remains crisp"));
  await active.click();
  assert.equal(await source.getAttribute("contenteditable"), "false");
  console.log("PASS double-click wake, live ghost updates, outside-click lock");

  const options = [["Perfect", "perfect"], ["Small Over", "small-over"], ["Small Under", "small-under"], ["Full Over", "full-over"], ["Full Under", "full-under"]];
  for (const [label, value] of options) {
    await page.getByRole("button", { name: "Ghost text alignment", exact: true }).click();
    await page.getByRole("option", { name: label, exact: true }).click();
    await page.waitForFunction((value) => document.querySelector('[data-testid="onion-ghost-layer"]')?.getAttribute("data-alignment") === value, value);
  }
  await page.waitForTimeout(900);
  assert.equal((await (await api.get(`/api/documents/${doc.id}`)).json()).document.onionAlignment, "full-under");
  console.log("PASS all five ghost alignment modes and persistence");

  await page.getByTitle("Change Active pane drafting font", { exact: true }).click();
  await page.getByRole("option", { name: /^Inter/ }).click();
  await page.waitForTimeout(900);
  const saved = (await (await api.get(`/api/documents/${doc.id}`)).json()).document;
  assert.equal(saved.activeFont, "Inter");
  assert.equal(saved.inactiveFont, "Newsreader");
  console.log("PASS independent pane fonts");

  await page.getByRole("button", { name: "Open Studio Settings", exact: true }).click();
  await page.getByLabel("Default onion skin softness", { exact: true }).focus();
  await page.getByLabel("Default onion skin softness", { exact: true }).press("End");
  await page.waitForTimeout(350);
  assert.equal(await page.getByTestId("settings-reference-preview").evaluate((el) => getComputedStyle(el).filter), "none");
  assert.equal(await page.getByTestId("settings-reference-preview").evaluate((el) => getComputedStyle(el).opacity), "1");
  await page.screenshot({ path: ".artifacts/preferences.png" });
  await page.getByRole("button", { name: "Close settings", exact: true }).click();
  console.log("PASS preferences preserve reference clarity");

  for (const [value, ratio] of [["16:9", 16 / 9], ["4:3", 4 / 3], ["3:2", 3 / 2], ["5:4", 5 / 4], ["21:9", 21 / 9], ["16:10", 1.6]]) {
    await page.getByRole("button", { name: "Change display aspect ratio", exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${value} `) }).click();
    await page.waitForTimeout(500);
    const box = await page.locator(".onion-window-chassis").boundingBox();
    assert(Math.abs(box.width / box.height - ratio) < .01, `${value} frame ratio should be correct`);
  }
  console.log("PASS common PC display ratios");

  await page.setViewportSize({ width: 390, height: 844 });
  await api.patch("/api/settings", { data: { theme: "literary" } });
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await settle();
  await page.screenshot({ path: ".artifacts/home-mobile.png" });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  console.log("PASS compact-screen library layout");
  assert.deepEqual(errors, [], "No browser runtime errors");
  console.log("ALL STUDIO REGRESSION TESTS PASSED");
} finally {
  await context.close();
  await browser.close();
  for (const id of createdIds) await api.delete(`/api/documents/${id}`);
  await api.patch("/api/settings", { data: originalSettings });
  const finalDocuments = (await (await api.get("/api/documents")).json()).documents;
  assert.deepEqual(finalDocuments.map((doc) => doc.id).sort(), originalDocuments.map((doc) => doc.id).sort(), "Existing manuscripts must remain untouched");
  await api.dispose();
}
