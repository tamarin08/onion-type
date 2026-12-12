"use client";
import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
export function useFullscreen() {
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    let alive = true;
    const native = window.onionDesktop;
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    native?.getFullscreen().then(value => { if (alive) setFullscreen(value); }).catch(() => {});
    const unsubscribe = native?.onFullscreenChange(setFullscreen);
    document.addEventListener("fullscreenchange", update);
    return () => { alive = false; unsubscribe?.(); document.removeEventListener("fullscreenchange", update); };
  }, []);
  async function toggle() {
    if (window.onionDesktop) setFullscreen(await window.onionDesktop.setFullscreen(!fullscreen));
    else if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }
  return { fullscreen, toggle };
}
export function FullscreenControl() {
  const { fullscreen, toggle } = useFullscreen();
  return <button type="button" className="fullscreen-control" onClick={() => void toggle().catch(() => {})} title={fullscreen ? "Leave fullscreen (Esc / F11)" : "Fullscreen (F11 / ⌘⇧F)"} aria-label={fullscreen ? "Leave fullscreen" : "Enter fullscreen"}>{fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}</button>;
}
