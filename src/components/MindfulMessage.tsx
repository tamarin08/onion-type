"use client";
import { useEffect, useState } from "react";
import { Leaf, X } from "lucide-react";
import { dailyMessage } from "@/lib/mindful-messages";
export function MindfulMessage({ compact = false }: { compact?: boolean }) {
  const [message, setMessage] = useState("");
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      const now = new Date();
      setMessage(dailyMessage(now));
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      clearTimeout(timer);
      timer = setTimeout(update, Math.max(1000, tomorrow.getTime() - now.getTime() + 100));
    };
    update(); window.addEventListener("focus", update);
    return () => { clearTimeout(timer); window.removeEventListener("focus", update); };
  }, []);
  if (!message || hidden) return null;
  if (compact) return <div className="mindful-compact">
    <button type="button" aria-expanded={open} aria-label="Today's mindful message" onClick={() => setOpen(!open)}><Leaf size={13} /><span>A moment</span></button>
    {open && <aside className="mindful-popover"><span className="mindful-label">A moment for the writer</span><p>{message}</p><button type="button" onClick={() => setOpen(false)}>Back to the page</button></aside>}
  </div>;
  return <aside className="mindful-message" aria-label="Today's mindful message"><Leaf size={17} aria-hidden="true" /><div><span className="mindful-label">A moment for the writer</span><p>{message}</p></div><button type="button" onClick={() => setHidden(true)} aria-label="Dismiss mindful message"><X size={14} /></button></aside>;
}
