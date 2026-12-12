"use client";
import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type {} from "@tiptap/extension-table/kit";
import { Link2, Table2, Unlink } from "lucide-react";
export function ExtraFormattingTools({ editor }: { editor: Editor | null }) {
  const [menu, setMenu] = useState<"link" | "table" | null>(null);
  const [href, setHref] = useState("");
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setMenu(null); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setMenu(null); };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); };
  }, [menu]);
  return <div ref={ref} className="extra-format-tools">
    <button type="button" className="format-extra-button" aria-label="Insert or edit link" aria-expanded={menu === "link"} aria-pressed={editor?.isActive("link") ?? false} onMouseDown={e => e.preventDefault()} onClick={() => { setHref(editor?.getAttributes("link").href || ""); setError(""); setMenu(menu === "link" ? null : "link"); }}><Link2 size={15} /></button>
    <button type="button" className="format-extra-button" aria-label="Table actions" aria-expanded={menu === "table"} onMouseDown={e => e.preventDefault()} onClick={() => setMenu(menu === "table" ? null : "table")}><Table2 size={15} /></button>
    {menu === "link" && <form className="format-popover link-popover" aria-label="Edit hyperlink" onSubmit={e => {
      e.preventDefault();
      if (!/^(https?:\/\/|mailto:)/i.test(href.trim())) { setError("Use a full https://, http://, or mailto: address."); return; }
      try { new URL(href.trim()); } catch { setError("Enter a valid link address."); return; }
      editor?.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run(); setMenu(null);
    }}><label htmlFor="manuscript-link">Link address</label><input id="manuscript-link" autoFocus value={href} onChange={e => setHref(e.target.value)} placeholder="https://example.com" /><div><button type="submit">Apply link</button><button type="button" onClick={() => { editor?.chain().focus().extendMarkRange("link").unsetLink().run(); setMenu(null); }}><Unlink size={13} />Remove</button></div>{error && <p role="alert">{error}</p>}</form>}
    {menu === "table" && <div className="format-popover" role="menu" aria-label="Table actions menu">{[
      ["Insert 3 × 3 table", () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), false],
      ["Add row below", () => editor?.chain().focus().addRowAfter().run(), true],
      ["Add column after", () => editor?.chain().focus().addColumnAfter().run(), true],
      ["Toggle header row", () => editor?.chain().focus().toggleHeaderRow().run(), true],
      ["Delete row", () => editor?.chain().focus().deleteRow().run(), true],
      ["Delete column", () => editor?.chain().focus().deleteColumn().run(), true],
      ["Remove table", () => editor?.chain().focus().deleteTable().run(), true],
    ].map(([label, run, needsTable]) => <button key={String(label)} role="menuitem" type="button" disabled={!editor || (Boolean(needsTable) && !editor.isActive("table"))} onMouseDown={e => e.preventDefault()} onClick={() => { (run as () => void)(); setMenu(null); }}>{String(label)}</button>)}</div>}
  </div>;
}
