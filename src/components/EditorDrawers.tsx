"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  ArrowRightLeft,
  BookmarkPlus,
  ChevronDown,
  Download,
  History,
  Layers,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import type { SerializedSnapshot } from "@/lib/db-helpers";
import { extractPlainText, sanitizeEditorHtml } from "@/lib/sanitize";

/* ==================== EXPORT DROPDOWN ==================== */

export function ExportMenu({ docId, title, beforeExport }: { docId: string; title: string; beforeExport: () => Promise<boolean> }) {
  const [exportError, setExportError] = useState("");
  const [exportLayer, setExportLayer] = useState("active");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const download = async (format: string, layer = exportLayer) => {
    const printTab = format === "pdf" && !window.onionDesktop ? window.open("about:blank", "_blank") : null;
    setExportError("");
    try {
      if (!await beforeExport()) throw new Error("Save the latest changes before exporting.");
      if (format === "pdf") {
        if (window.onionDesktop) await window.onionDesktop.savePdf(docId, title, layer);
        else {
          if (!printTab) throw new Error("Allow a new tab to print or save this manuscript as PDF.");
          printTab.opener = null;
          printTab.location.href = `/api/documents/${docId}/export?format=print&layer=${layer}&autoprint=1`;
        }
      } else {
        const a = document.createElement("a");
        a.href = `/api/documents/${docId}/export?format=${format}&layer=${layer}`;
        a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
      }
      setOpen(false);
    } catch (error) { printTab?.close(); setExportError(error instanceof Error ? error.message : "Export failed. Please retry."); }
  };

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Export manuscript"
        className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] px-2 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Export</span>
        <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1.5 text-[12px] shadow-xl">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
            {exportLayer === "active" ? "Active Draft" : exportLayer === "inactive" ? "Reference Draft" : "Both Drafts"}
          </div>
          <div className="export-layer-picker" role="group" aria-label="Choose export layer">{[["active", "Active"], ["inactive", "Reference"], ["both", "Both"]].map(([value, label]) => <button key={value} type="button" aria-pressed={exportLayer === value} onClick={() => setExportLayer(value)}>{label}</button>)}</div>
          <button
            type="button"
            onClick={() => download("md")}
            className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <span>Markdown</span>
            <span className="text-[10.5px] text-[var(--ink-muted)]">.md</span>
          </button>
          <button
            type="button"
            onClick={() => download("txt")}
            className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <span>Plain Text</span>
            <span className="text-[10.5px] text-[var(--ink-muted)]">.txt</span>
          </button>
          <button
            type="button"
            onClick={() => download("html")}
            className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <span>Formatted HTML</span>
            <span className="text-[10.5px] text-[var(--ink-muted)]">.html</span>
          </button>

          {[["docx", "Word document", ".docx"], ["pdf", "PDF / Print", ".pdf"]].map(([format, label, ext]) => <button key={format} type="button" onClick={() => void download(format)} className="export-extra"><span>{label}</span><span>{ext}</span></button>)}
          {exportError && <p role="alert" className="export-error">{exportError}</p>}
          <div className="my-1.5 h-px bg-[var(--border-hairline)]" />
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
            Dual-Layer Archive
          </div>
          <button
            type="button"
            onClick={() => download("md", "both")}
            className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <span>Both Panes (Notes)</span>
            <span className="text-[10.5px] text-[var(--ink-muted)]">.md</span>
          </button>
          <button type="button" onClick={() => void download("docx", "both")} className="export-extra"><span>Both Panes (Word)</span><span>.docx</span></button>
          <button type="button" onClick={() => void download("pdf", "both")} className="export-extra"><span>Both Panes (PDF)</span><span>.pdf</span></button>
          <button
            type="button"
            onClick={() => download("onion", "both")}
            className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-left font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <span>Onion Type Bundle</span>
            <span className="text-[10px]">.onion.json</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== ADVANCE PASS (RECURSIVE ROTATION) MODAL ==================== */

export function AdvancePassModal(props: {
  open: boolean;
  passNumber: number;
  activeWordCount: number;
  busy: boolean;
  onClose: () => void;
  onConfirm: (opts: { label: string; keepActiveCopy: boolean }) => void;
  onSwapPanes: () => void;
}) {
  if (!props.open) return null;
  return <AdvancePassModalInner key={props.passNumber} {...props} />;
}

function AdvancePassModalInner({
  passNumber,
  activeWordCount,
  busy,
  onClose,
  onConfirm,
  onSwapPanes,
}: {
  passNumber: number;
  activeWordCount: number;
  busy: boolean;
  onClose: () => void;
  onConfirm: (opts: { label: string; keepActiveCopy: boolean }) => void;
  onSwapPanes: () => void;
}) {
  const [label, setLabel] = useState(`Pass ${passNumber} completed`);
  const [keepActiveCopy, setKeepActiveCopy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Advance to next recursive writing pass"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--chrome-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[var(--accent)]" />
            <h2
              className="text-[16px] font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Advance to Pass {passNumber + 1}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[var(--radius-sm)] p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            Your current pair will be safely archived in{" "}
            <strong>Pass History</strong>. Your Active draft ({activeWordCount}{" "}
            words) will shift down into the locked{" "}
            <strong>Inactive ghost sheet</strong> so you can write Pass{" "}
            {passNumber + 1} right over it.
          </p>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Archive Label
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={`Pass ${passNumber} snapshot`}
              maxLength={120}
              className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKeepActiveCopy(false)}
              className={`rounded-[var(--radius-md)] border p-2.5 text-left transition-colors ${
                !keepActiveCopy
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                Fresh Active Sheet
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Blank foreground over new ghost
              </div>
            </button>
            <button
              type="button"
              onClick={() => setKeepActiveCopy(true)}
              className={`rounded-[var(--radius-md)] border p-2.5 text-left transition-colors ${
                keepActiveCopy
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                Keep Active Copy
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Edit inline over self-ghost
              </div>
            </button>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onSwapPanes();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Or simply swap Inactive ↔ Active contents</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm({ label: label.trim(), keepActiveCopy })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Layers className="h-3.5 w-3.5" />
            )}
            <span>Start Pass {passNumber + 1}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== PASS HISTORY DRAWER ==================== */

export function PassHistoryDrawer({
  open,
  passNumber,
  snapshots,
  busy,
  onClose,
  onSaveMilestone,
  onRestore,
}: {
  open: boolean;
  passNumber: number;
  snapshots: SerializedSnapshot[];
  busy: boolean;
  onClose: () => void;
  onSaveMilestone: (label: string) => void;
  onRestore: (snapshotId: string) => void;
}) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Recursive Pass History"
    >
      <aside className="flex h-full w-full max-w-sm flex-col border-l border-[var(--border-strong)] bg-[var(--chrome-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--accent)]" />
            <div>
              <h2
                className="text-[15.5px] font-semibold leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Pass History
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Currently drafting Pass {passNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pass history"
            className="rounded-[var(--radius-sm)] p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveMilestone(label.trim());
            setLabel("");
          }}
          className="flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--chrome-toolbar)] px-4 py-3"
        >
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label current snapshot…"
            className="h-8 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--accent)] px-3 text-[11.5px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </form>

        <div className="onion-scroll flex-1 space-y-2.5 overflow-y-auto p-4">
          {snapshots.length === 0 ? (
            <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-hairline)] px-4 py-10 text-center text-[12px] text-[var(--ink-muted)]">
              No archived passes yet. Save a milestone above or advance to the
              next pass to preserve layers here.
            </div>
          ) : (
            snapshots.map((snap) => {
              const snippet =
                extractPlainText(snap.activeContent) ||
                extractPlainText(snap.inactiveContent) ||
                "Empty layer snapshot";
              return (
                <div
                  key={snap.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold text-[var(--ink-primary)]">
                        {snap.label || `Pass ${snap.passNumber}`}
                      </div>
                      <div
                        className="mt-0.5 text-[10.5px] text-[var(--ink-muted)]"
                        style={{ fontFamily: "var(--font-mono-ui)" }}
                      >
                        Pass {snap.passNumber} · {snap.wordCountActive}w /{" "}
                        {snap.wordCountInactive}w ·{" "}
                        {new Date(snap.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRestore(snap.id)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore</span>
                    </button>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                    {snippet}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}

/* ==================== FIND & REPLACE BAR (ACTIVE PANE ONLY) ==================== */

export function FindReplaceBar({
  open,
  editor,
  onClose,
}: {
  open: boolean;
  editor: Editor | null;
  onClose: () => void;
}) {
  if (!open) return null;
  return <FindReplaceBarInner editor={editor} onClose={onClose} />;
}

function FindReplaceBarInner({
  editor,
  onClose,
}: {
  editor: Editor | null;
  onClose: () => void;
}) {
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [status, setStatus] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(t);
  }, []);

  const findNext = () => {
    if (!editor || !findText) return;
    const needle = findText.toLowerCase();
    const { doc, selection } = editor.state;
    const matches: Array<{ from: number; to: number }> = [];

    doc.descendants((node, pos) => {
      if (!node.isText || !node.text) return;
      const hay = node.text.toLowerCase();
      let idx = hay.indexOf(needle);
      while (idx !== -1) {
        matches.push({ from: pos + idx, to: pos + idx + findText.length });
        idx = hay.indexOf(needle, idx + needle.length);
      }
    });

    if (matches.length === 0) {
      setStatus("0 matches");
      return;
    }

    const next =
      matches.find((m) => m.from >= selection.to) ?? matches[0];
    const index = matches.indexOf(next) + 1;
    editor.chain().focus().setTextSelection(next).scrollIntoView().run();
    setStatus(`${index} of ${matches.length}`);
  };

  const replaceCurrent = () => {
    if (!editor || !findText) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to);
    if (selected.toLowerCase() === findText.toLowerCase()) {
      editor.chain().focus().insertContentAt({ from, to }, replaceText).run();
      setStatus("Replaced");
      findNext();
    } else {
      findNext();
    }
  };

  const replaceAll = () => {
    if (!editor || !findText) return;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(escaped, "gi");
    const html = editor.getHTML();
    let count = 0;
    // Replace only text segments outside HTML tags
    const nextHtml = html.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, text) => {
      if (tag) return tag;
      return String(text).replace(re, () => {
        count += 1;
        return replaceText;
      });
    });
    if (count > 0) {
      editor.commands.setContent(sanitizeEditorHtml(nextHtml), {
        emitUpdate: true,
      });
      setStatus(`Replaced ${count}`);
    } else {
      setStatus("0 matches");
    }
  };

  return (
    <div className="absolute right-4 top-12 z-30 w-72 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-2.5 shadow-xl">
      <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
        <span>Find in Active Pane</span>
        <div className="flex items-center gap-1.5">
          {status && (
            <span
              className="normal-case text-[var(--accent)]"
              style={{ fontFamily: "var(--font-mono-ui)" }}
            >
              {status}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close find bar"
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <input
          ref={inputRef}
          type="text"
          value={findText}
          onChange={(e) => setFindText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              findNext();
            } else if (e.key === "Escape") {
              onClose();
            }
          }}
          placeholder="Find text…"
          className="h-7 w-full rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
        />
        <input
          type="text"
          value={replaceText}
          onChange={(e) => setReplaceText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              replaceCurrent();
            } else if (e.key === "Escape") {
              onClose();
            }
          }}
          placeholder="Replace with…"
          className="h-7 w-full rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
        />
        <div className="flex items-center justify-end gap-1 pt-0.5">
          <button
            type="button"
            onClick={findNext}
            className="h-6 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            Next
          </button>
          <button
            type="button"
            onClick={replaceCurrent}
            className="h-6 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            Replace
          </button>
          <button
            type="button"
            onClick={replaceAll}
            className="h-6 rounded-[var(--radius-sm)] bg-[var(--accent)] px-2 text-[11px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            All
          </button>
        </div>
      </div>
    </div>
  );
}
