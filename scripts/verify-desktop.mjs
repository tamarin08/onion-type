import { desktopExecutable, desktopArgs } from "./desktop-executable.mjs";
import { _electron as electron } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
await mkdir(path.join(root, "work"), { recursive: true });
const temp = await mkdtemp(path.join(root, "work", "desktop-check-"));
let desktop;
const errors = [];

async function launch() {
  const app = await electron.launch({
    executablePath: desktopExecutable(root),
    args: desktopArgs,
    env: { ...process.env, ONION_TYPE_USER_DATA_DIR: temp, ELECTRON_DISABLE_SECURITY_WARNINGS: "true" },
    timeout: 120000,
  });
  desktop = { app };
  app.process().on("exit", (code) => console.log("App process exited:", code));
  app.process().stderr?.on("data", (data) => process.stderr.write(data));
  console.log("Launched packaged app, profile:", temp);
  await app.evaluate(({ session }) => {
    return session.defaultSession.setProxy({ mode: "fixed_servers", proxyRules: "http=127.0.0.1:9;https=127.0.0.1:9", proxyBypassRules: "<local>;127.0.0.1;localhost" });
  });
  const win = await app.firstWindow({ timeout: 30000 });
  desktop.win = win;
  console.log("First window URL:", win.url());
  win.on("pageerror", (error) => errors.push(error.message));
  await win.waitForURL(/^http:\/\/127\.0\.0\.1:\d+\//, { timeout: 120000 });
  console.log("Local service loaded:", win.url());
  await win.getByRole("button", { name: "New File", exact: true }).waitFor({ timeout: 30000 });
  return { app, win };
}

try {
  await mkdir(path.join(root, ".artifacts"), { recursive: true });
  desktop = await launch();
  assert((await desktop.win.evaluate(() => navigator.userAgent)).includes("OnionTypeDesktop/"));
  assert.equal(await desktop.win.getByText("Get Onion Type for Windows").count(), 0);
  const initial = await desktop.win.evaluate(async () => (await (await fetch("/api/documents")).json()).documents);
  assert.equal(initial.length, 1);
  assert.equal(initial[0].title, "Tutorial");
  const created = await desktop.win.evaluate(async () => {
    const response = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Desktop persistence test", activeContent: "<p>Saved offline.</p>" }) });
    return response.json();
  });
  assert(created.document.id);
  await desktop.win.evaluate(() => fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ theme: "metro" }) }));
  const apiChecks = await desktop.win.evaluate(async (id) => {
    async function json(url, method, data) {
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    }
    const duplicate = await json(`/api/documents/${id}/duplicate`, "POST");
    const snapshot = await json(`/api/documents/${id}/snapshots`, "POST", { label: "Offline test" });
    const advance = await json(`/api/documents/${id}/advance-pass`, "POST", { keepActiveCopy: true });
    const exported = await json(`/api/documents/${id}/export?format=onion`, "GET");
    const imported = await json("/api/documents/import", "POST", { filename: "test.onion.json", content: JSON.stringify(exported) });
    const text = await (await fetch(`/api/documents/${id}/export?format=txt`)).text();
    let externalBlocked = false;
    try { await fetch("https://example.com", { signal: AbortSignal.timeout(3000) }); } catch { externalBlocked = true; }
    await document.fonts.ready;
    return { duplicate: !!duplicate.document.id, snapshots: snapshot.snapshots.length, pass: advance.document.passNumber, imported: !!imported.document.id, text, externalBlocked, fontsLoaded: document.fonts.check('18px ' + getComputedStyle(document.documentElement).getPropertyValue('--font-newsreader').split(',')[0]) };
  }, created.document.id);
  assert(apiChecks.duplicate);
  assert(apiChecks.snapshots >= 1);
  assert.equal(apiChecks.pass, 2);
  assert(apiChecks.imported);
  assert(apiChecks.text.includes("Saved offline"));
  assert(apiChecks.externalBlocked);
  assert(apiChecks.fontsLoaded);
  console.log("PASS offline create, duplicate, snapshots, advance pass, export/import and bundled fonts");
  await desktop.win.screenshot({ path: path.join(root, ".artifacts/desktop-shell.png") });
  await desktop.win.goto(`http://127.0.0.1:${new URL(desktop.win.url()).port}/editor/${created.document.id}`);
  const active = desktop.win.locator('[data-testid="active-editor-layer"] .ProseMirror');
  await active.waitFor();
  const finalDraft = "Saved immediately before closing. " + "A long offline manuscript. ".repeat(4500);
  await active.fill(finalDraft);
  // A failed save must retain the window and the pending draft for a retry.
  await desktop.app.evaluate(({ dialog }) => {
    globalThis.__onionSaveErrors = [];
    dialog.showErrorBox = (title, message) => globalThis.__onionSaveErrors.push({ title, message });
  });
  const saveRoute = `**/api/documents/${created.document.id}`;
  await desktop.win.route(saveRoute, (route) => route.request().method() === "PATCH" ? route.fulfill({ status: 500, contentType: "application/json", body: '{"error":"simulated save failure"}' }) : route.continue());
  await desktop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await desktop.win.waitForTimeout(1200);
  const failedClose = await desktop.app.evaluate(({ BrowserWindow }) => ({ errors: globalThis.__onionSaveErrors.length, enabled: BrowserWindow.getAllWindows()[0]?.isEnabled() }));
  assert.equal(failedClose.errors, 1);
  assert.equal(failedClose.enabled, true);
  await desktop.win.unroute(saveRoute);
  console.log("PASS failed save keeps the writing window open and allows retry");
  // Retry through the native window before destroying the renderer.
  await desktop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await new Promise((resolve) => setTimeout(resolve, 2400));
  desktop = undefined;
  await new Promise((resolve) => setTimeout(resolve, 1200));

  desktop = await launch();
  const persisted = await desktop.win.evaluate(async (id) => ({ doc: await (await fetch(`/api/documents/${id}`)).json(), settings: await (await fetch("/api/settings")).json() }), created.document.id);
  assert.equal(persisted.doc.document.title, "Desktop persistence test");
  assert(persisted.doc.document.activeContent.includes(finalDraft), "The complete final draft over 64 KB must survive closing the app");
  assert.equal(persisted.settings.settings.theme, "metro");
  assert.deepEqual(errors, []);
  console.log("PASS Electron shell starts the bundled local server without external PostgreSQL");
  console.log("PASS local manuscript and Metro preference survive complete app restart");
  console.log("PASS desktop app hides the Windows installer link");
} catch (error) {
  console.error("Verification failure:", error);
  if (desktop?.win) await desktop.win.screenshot({ path: path.join(root, ".artifacts/desktop-failure.png") }).catch(() => {});
  throw error;
} finally {
  if (desktop) await desktop.app.close().catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 500));
  // Keep this isolated test profile available for diagnostics. It contains test data only.
  console.log("Test profile:", temp);
}
