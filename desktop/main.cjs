"use strict";

const { app, BrowserWindow, dialog, shell, session, ipcMain, Menu } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

app.setName("Onion Type");
app.setAppUserModelId("com.oniontype.writer");
// Allows an isolated profile for verification without touching real manuscripts.
if (process.env.ONION_TYPE_USER_DATA_DIR) {
  app.setPath("userData", path.resolve(process.env.ONION_TYPE_USER_DATA_DIR));
}

let mainWindow = null;
let server = null;
let quitting = false;
let serverUrl = "";
function isLocalUrl(url) {
  try { return new URL(url).origin === serverUrl; } catch { return false; }
}
let closeAllowed = false;
let preparingClose = false;
const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(start).catch((error) => {
    dialog.showErrorBox("Onion Type could not start", `${error.message}\n\nYour manuscripts remain safely stored in your user data folder.`);
    app.quit();
  });
}

function availablePort() {
  return new Promise((resolve, reject) => {
    const listener = net.createServer();
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", () => {
      const address = listener.address();
      if (!address || typeof address === "string") return reject(new Error("Could not allocate a local port."));
      const port = address.port;
      listener.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

async function waitForServer(url, child) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`The local writing service stopped unexpectedly (code ${child.exitCode}).`);
    try {
      const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1800) });
      if (response.ok && (await response.json()).ok) return;
    } catch { /* database may still be starting */ }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error("The local writing service took too long to start.");
}

async function start() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === "darwin" ? [{ role: "appMenu" }] : []),
    { label: "Edit", submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] },
    { label: "View", submenu: [{ role: "togglefullscreen", accelerator: process.platform === "darwin" ? "Command+Control+F" : "F11" }] },
  ]));
  const root = app.isPackaged ? path.join(process.resourcesPath, "server") : path.resolve(__dirname, "../.next/standalone");
  const entry = path.join(root, "server.js");
  if (!fs.existsSync(entry)) throw new Error("The bundled writing service is missing. Reinstall Onion Type.");

  const dataDir = app.getPath("userData");
  fs.mkdirSync(dataDir, { recursive: true });
  const logPath = path.join(dataDir, "onion-type.log");
  const log = fs.createWriteStream(logPath, { flags: "a" });
  const port = await availablePort();
  serverUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [entry], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
      ONION_DESKTOP_DATA_DIR: dataDir,
      DATABASE_URL: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.pipe(log);
  server.stderr.pipe(log);
  server.on("error", (error) => log.write(`Server error: ${error.message}\n`));
  server.on("exit", (code) => {
    if (!quitting && mainWindow) dialog.showErrorBox("Writing service stopped", `Onion Type's local service stopped (code ${code}). Please restart the app. Your files are still on this computer.\n\nLog: ${logPath}`);
  });

  mainWindow = new BrowserWindow({
    title: "Onion Type",
    width: 1440,
    height: 900,
    minWidth: 720,
    minHeight: 560,
    backgroundColor: "#f4f0e7",
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.png"),
    fullscreenable: true,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), nodeIntegration: false, contextIsolation: true, sandbox: true },
  });
  mainWindow.setMenuBarVisibility(false);
  const trusted = event => mainWindow && event.sender === mainWindow.webContents && isLocalUrl(event.sender.getURL());
  ipcMain.handle("onion:fullscreen-get", event => trusted(event) ? mainWindow.isFullScreen() : false);
  ipcMain.handle("onion:fullscreen-set", (event, value) => {
    if (!trusted(event)) throw new Error("Unavailable outside the writing room");
    mainWindow.setFullScreen(Boolean(value));
    return Boolean(value);
  });
  for (const [name, value] of [["enter-full-screen", true], ["leave-full-screen", false]]) {
    mainWindow.on(name, () => mainWindow?.webContents.send("onion:fullscreen-changed", value));
  }
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11" || ((input.meta || input.control) && input.shift && input.key.toLowerCase() === "f")) {
      event.preventDefault(); mainWindow.setFullScreen(!mainWindow.isFullScreen());
    } else if (input.key === "Escape" && mainWindow.isFullScreen()) {
      event.preventDefault(); mainWindow.setFullScreen(false);
    }
  });
  ipcMain.handle("onion:save-pdf", async (event, data) => {
    if (!trusted(event) || !/^[a-f0-9-]{36}$/i.test(data?.id) || !["active", "inactive", "both"].includes(data.layer)) throw new Error("Invalid PDF request");
    const filename = String(data.title || "Manuscript").replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").slice(0, 100) + ".pdf";
    const choice = await dialog.showSaveDialog(mainWindow, { title: "Save manuscript as PDF", defaultPath: path.join(app.getPath("documents"), filename), filters: [{ name: "PDF document", extensions: ["pdf"] }] });
    if (choice.canceled || !choice.filePath) return { canceled: true };
    const printWindow = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true } });
    try {
      await printWindow.loadURL(`${serverUrl}/api/documents/${data.id}/export?format=print&layer=${data.layer}`);
      await printWindow.webContents.executeJavaScript("document.fonts.ready.then(() => true)");
      const pdf = await printWindow.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true });
      await fs.promises.writeFile(choice.filePath, pdf);
      return { canceled: false };
    } finally { printWindow.destroy(); }
  });
  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.on("close", (event) => {
    if (closeAllowed || !mainWindow || !isLocalUrl(mainWindow.webContents.getURL())) return;
    event.preventDefault();
    if (preparingClose) return;
    preparingClose = true;
    mainWindow.setEnabled(false);
    // Let the writing view finish ordinary requests before destroying Chromium.
    // Keepalive requests have a 64 KB limit, too small for long manuscripts.
    mainWindow.webContents.executeJavaScript(`(async () => {
      const pending = [];
      window.dispatchEvent(new CustomEvent("onion:before-close", { detail: pending }));
      await Promise.all(pending);
    })()`).then(() => {
      closeAllowed = true;
      mainWindow?.close();
    }).catch((error) => {
      mainWindow?.setEnabled(true);
      dialog.showErrorBox("Manuscript could not be saved", `${error.message}\n\nThe window has been kept open. Please retry saving before closing.`);
    }).finally(() => { preparingClose = false; });
  });
  mainWindow.on("closed", () => { mainWindow = null; });
  await mainWindow.loadFile(path.join(__dirname, "splash.html"));

  // The desktop renderer only needs the bundled loopback service.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ["http://*/*", "https://*/*"] },
    (details, callback) => callback({ cancel: new URL(details.url).origin !== serverUrl }),
  );

  session.defaultSession.on("will-download", (_event, item) => {
    // Let Electron display one native Save dialog for normal export downloads.
    item.setSaveDialogOptions({
      title: "Save manuscript",
      defaultPath: path.join(app.getPath("documents"), item.getFilename()),
    });
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && new URL(url).origin !== serverUrl) void shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== serverUrl && !url.startsWith("file://")) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    }
  });

  await waitForServer(serverUrl, server);
  if (mainWindow && !mainWindow.isDestroyed()) {
    const userAgent = mainWindow.webContents.getUserAgent() + ` OnionTypeDesktop/${app.getVersion()}`;
    await mainWindow.loadURL(serverUrl, { userAgent });
  }
}

app.on("window-all-closed", () => { if (!quitting) app.quit(); });
app.on("before-quit", (event) => {
  if (quitting) return;
  if (mainWindow && !closeAllowed && isLocalUrl(mainWindow.webContents.getURL())) {
    event.preventDefault();
    mainWindow.close();
    return;
  }
  quitting = true;
  if (!server || server.exitCode !== null) return;
  // Give the local database time to finish disk housekeeping after the renderer
  // has confirmed its pending manuscript saves.
  event.preventDefault();
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  setTimeout(() => {
    if (server && server.exitCode === null) server.kill();
    server = null;
    app.exit(0);
  }, 1800);
});
