"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  FileText,
  Layers,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { SerializedDocument } from "@/lib/db-helpers";

/* ==================== NEW FILE MODAL ==================== */

export function NewDocumentModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (doc: SerializedDocument) => void;
}) {
  if (!open) return null;
  return <NewDocumentModalInner onClose={onClose} onCreated={onCreated} />;
}

function NewDocumentModalInner({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (doc: SerializedDocument) => void;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [busy, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Untitled",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create file.");
        return;
      }
      onCreated(data.document);
    } catch {
      setError("Network error while creating file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Create new file"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--chrome-elevated)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[var(--accent)]" />
            <h2
              className="text-[16px] font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              New File
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[var(--radius-sm)] p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div>
            <label className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
              Title
            </label>
            <input
              ref={inputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled"
              maxLength={180}
              className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[14.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          {error && (
            <div className="rounded-[var(--radius-sm)] bg-[var(--status-danger-soft)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
              {error}
            </div>
          )}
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
            type="submit"
            disabled={busy}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>Create</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* ==================== IMPORT FILE MODAL ==================== */

function guessTitleFromFile(f: File | null): string {
  if (!f) return "";
  const cleaned = f.name
    .replace(/\.onion\.json$/i, "")
    .replace(/\.(txt|md|markdown|html|htm|json|docx)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return cleaned || "Imported Manuscript";
}

export function ImportFileModal({
  open,
  initialFile,
  onClose,
  onImported,
}: {
  open: boolean;
  initialFile: File | null;
  onClose: () => void;
  onImported: (doc: SerializedDocument) => void;
}) {
  if (!open) return null;
  return (
    <ImportFileModalInner
      key={initialFile ? `${initialFile.name}-${initialFile.size}` : "browse"}
      initialFile={initialFile}
      onClose={onClose}
      onImported={onImported}
    />
  );
}

function ImportFileModalInner({
  initialFile,
  onClose,
  onImported,
}: {
  initialFile: File | null;
  onClose: () => void;
  onImported: (doc: SerializedDocument) => void;
}) {
  const [file, setFile] = useState<File | null>(initialFile);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState(() => guessTitleFromFile(initialFile));
  const [targetPane, setTargetPane] = useState<"inactive" | "active" | "both">(
    "inactive"
  );
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFile = async (f: File) => {
    setFile(f);
    setError("");
    setTitle(guessTitleFromFile(f));
    try {
      if (f.name.toLowerCase().endsWith(".docx")) { setPreview(""); return; }
      const text = await f.text();
      setPreview(text.slice(0, 420));
    } catch {
      setPreview("");
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (initialFile && !initialFile.name.toLowerCase().endsWith(".docx")) {
      initialFile
        .text()
        .then((text) => {
          if (!cancelled) setPreview(text.slice(0, 420));
        })
        .catch(() => {
          if (!cancelled) setPreview("");
        });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
    };
  }, [initialFile, busy, onClose]);

  const isOnionBundle =
    file !== null &&
    (file.name.toLowerCase().endsWith(".onion.json") ||
      file.name.toLowerCase().endsWith(".json"));

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a Word, text, Markdown, HTML, or .onion.json file.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("targetPane", targetPane);
      if (title.trim()) fd.append("title", title.trim());

      const res = await fetch("/api/documents/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Import failed.");
        return;
      }
      onImported(data.document);
    } catch {
      setError("Network error while importing file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Import file into Onion Type"
    >
      <form
        onSubmit={handleImport}
        className="w-full max-w-lg overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--chrome-elevated)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[var(--accent)]" />
            <h2
              className="text-[16px] font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Import File
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[var(--radius-sm)] p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.txt,.md,.markdown,.html,.htm,.json,.onion.json,text/plain,text/markdown,text/html,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFile(f);
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void loadFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-[var(--radius-md)] border border-dashed px-4 py-6 text-center transition-colors ${
              dragActive
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border-strong)] bg-[var(--surface-card)] hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            {file ? (
              <div className="flex flex-col items-center gap-1">
                <FileText className="h-6 w-6 text-[var(--accent)]" />
                <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {file.name}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {(file.size / 1024).toFixed(1)} KB · Click to choose another file
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <Upload className="h-6 w-6 text-[var(--ink-muted)]" />
                <div className="text-[13px] font-medium text-[var(--ink-primary)]">
                  Drop a manuscript here, or click to browse
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Supports .docx, .txt, .md, .html, and .onion.json (up to 10 MB). Word import keeps text, headings, lists, links, and tables; images and page layout are omitted.
                </div>
              </div>
            )}
          </div>

          {file && (
            <>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                  Manuscript Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {isOnionBundle ? (
                <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2.5 text-[12px] text-[var(--ink-primary)]">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span>
                    Dual-layer <strong>Onion Type archive</strong> detected. Both
                    Inactive ghost content, Active draft content, fonts, and
                    softness settings will be restored.
                  </span>
                </div>
              ) : (
                <div>
                  <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                    Place Imported Text Into
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        id: "inactive" as const,
                        label: "Inactive Pane",
                        sub: "Ghost trace layer",
                      },
                      {
                        id: "active" as const,
                        label: "Active Pane",
                        sub: "Editable foreground",
                      },
                      {
                        id: "both" as const,
                        label: "Both Panes",
                        sub: "Trace over self",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTargetPane(opt.id)}
                        className={`rounded-[var(--radius-md)] border px-2.5 py-2 text-left transition-colors ${
                          targetPane === opt.id
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                          {opt.label}
                        </div>
                        <div className="text-[10.5px] text-[var(--ink-muted)]">
                          {opt.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {preview && !isOnionBundle && (
                <pre
                  className="max-h-24 overflow-hidden whitespace-pre-wrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--pane-inactive-sleep-bg)] p-2.5 text-[11px] leading-relaxed text-[var(--ink-muted)]"
                  style={{ fontFamily: "var(--font-mono-ui)" }}
                >
                  {preview}
                  {preview.length >= 420 ? "…" : ""}
                </pre>
              )}
            </>
          )}

          {error && (
            <div className="rounded-[var(--radius-sm)] bg-[var(--status-danger-soft)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
              {error}
            </div>
          )}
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
            type="submit"
            disabled={busy || !file}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>Import &amp; Open</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* ==================== DELETE CONFIRM MODAL ==================== */

export function DeleteConfirmModal({
  doc,
  busy,
  onCancel,
  onConfirm,
}: {
  doc: SerializedDocument | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, busy, onCancel]);

  if (!doc) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Delete manuscript"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--chrome-elevated)] shadow-2xl">
        <div className="p-5">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
            <Trash2 className="h-4 w-4" />
          </div>
          <h3
            className="text-[16px] font-semibold text-[var(--ink-primary)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Delete “{doc.title}”?
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
            Both its Inactive ghost sheet, Active draft, and archived writing
            passes will be permanently removed.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            Keep File
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--status-danger)] px-3.5 text-[12.5px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
