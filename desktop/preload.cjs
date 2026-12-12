"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("onionDesktop", {
  getFullscreen: () => ipcRenderer.invoke("onion:fullscreen-get"),
  setFullscreen: value => ipcRenderer.invoke("onion:fullscreen-set", Boolean(value)),
  onFullscreenChange: callback => {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on("onion:fullscreen-changed", listener);
    return () => ipcRenderer.removeListener("onion:fullscreen-changed", listener);
  },
  savePdf: (id, title, layer) => ipcRenderer.invoke("onion:save-pdf", { id, title, layer }),
});

// Also handle renderer-dispatched keys (accessibility tools and remote desktops).
// Native keys intercepted by before-input-event never reach this listener.
let fullscreen = false;
ipcRenderer.on("onion:fullscreen-changed", (_event, value) => { fullscreen = value; });
window.addEventListener("keydown", event => {
  if (event.repeat) return;
  const toggle = event.key === "F11" || ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "f");
  if (!toggle && !(event.key === "Escape" && fullscreen)) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (event.key === "Escape") ipcRenderer.invoke("onion:fullscreen-set", false).then(value => { fullscreen = value; }).catch(() => {});
  else ipcRenderer.invoke("onion:fullscreen-get").then(value => ipcRenderer.invoke("onion:fullscreen-set", !value)).then(value => { fullscreen = value; }).catch(() => {});
}, true);
