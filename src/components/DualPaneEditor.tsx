"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { TableKit } from "@tiptap/extension-table/kit";
import Typography from "@tiptap/extension-typography";
import {
  Copy,
  Check,
  ChevronLeft,
  History,
  Layers,
  Loader2,
  Lock,
  LockOpen,
  Settings,
} from "lucide-react";
import type { SerializedDocument, SerializedSnapshot } from "@/lib/db-helpers";
import {
  ASPECT_RATIO_PRESETS,
  getFontCssFamily,
  type OnionAlignmentId,
  type OnionTintId,
} from "@/lib/constants";
import {
  countChars,
  countWords,
  extractPlainText,
  prepareGhostHtml,
} from "@/lib/sanitize";
import { FullscreenControl } from "./FullscreenControl";
import { MindfulMessage } from "./MindfulMessage";
import { DesktopFrame } from "./DesktopFrame";
import { OnionLogo } from "./OnionLogo";
import { OnionGhostLayer } from "./OnionGhostLayer";
import { AspectRatioDropdown, ThemeDropdown } from "./AppChromeMenus";
import { FontPicker } from "./FontPicker";
import { SettingsDrawer } from "./SettingsDrawer";
import { useSettings } from "./SettingsContext";
import { EditorToolbar, InactiveAwakeToolbar } from "./EditorToolbar";
import {
  AdvancePassModal,
  ExportMenu,
  FindReplaceBar,
  PassHistoryDrawer,
} from "./EditorDrawers";

type DocPatch = Partial<
  Pick<
    SerializedDocument,
    | "title"
    | "subtitle"
    | "inactiveContent"
    | "activeContent"
    | "inactiveFont"
    | "activeFont"
    | "fontSize"
    | "lineHeight"
    | "onionSoftness"
    | "onionTint"
    | "onionVisible"
    | "onionAlignment"
    | "scrollSync"
    | "splitRatio"
  >
>;

export function DualPaneEditor({
  initialDocument,
  initialSnapshots,
}: {
  initialDocument: SerializedDocument;
  initialSnapshots: SerializedSnapshot[];
}) {
  const { settings, setSettingsOpen } = useSettings();

  const [doc, setDoc] = useState<SerializedDocument>(initialDocument);
  const [snapshots, setSnapshots] =
    useState<SerializedSnapshot[]>(initialSnapshots);
  const [titleDraft, setTitleDraft] = useState(initialDocument.title);
  const [inactiveHtml, setInactiveHtml] = useState(
    initialDocument.inactiveContent
  );
  const [activeHtml, setActiveHtml] = useState(initialDocument.activeContent);

  // Core requirement: Inactive pane defaults strictly to SLEEPING (locked)
  const [isInactiveAwake, setIsInactiveAwake] = useState(false);

  // Force clean toolbar active-mark repaint as caret moves
  const [, setToolbarTick] = useState(0);

  // Save state
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">(
    "saved"
  );
  const saveInFlightRef = useRef<Promise<boolean> | null>(null);
  const pendingPatchRef = useRef<DocPatch>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals & drawers
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneError, setCloneError] = useState("");
  const [findOpen, setFindOpen] = useState(false);
  const [passBusy, setPassBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!cloneOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>('[aria-labelledby="trace-title"]');
    const buttons = () => Array.from(dialog?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    buttons()[0]?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !passBusy) { event.preventDefault(); setCloneOpen(false); }
      if (event.key === "Tab") {
        const items = buttons(); if (!items.length) { event.preventDefault(); return; }
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); if (document.activeElement === document.body || dialog?.contains(document.activeElement)) previous?.focus(); };
  }, [cloneOpen, passBusy]);

  // Layout refs
  const inactivePaneRef = useRef<HTMLDivElement>(null);
  const inactiveScrollRef = useRef<HTMLDivElement>(null);
  const activeScrollRef = useRef<HTMLDivElement>(null);
  const ghostLayerRef = useRef<HTMLDivElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const scrollGuardRef = useRef<"inactive" | "active" | null>(null);
  const [ghostHeight, setGhostHeight] = useState(0);
  const [isResizingSplit, setIsResizingSplit] = useState(false);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const flushSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    while (saveInFlightRef.current) await saveInFlightRef.current;
    const payload = pendingPatchRef.current;
    pendingPatchRef.current = {};
    if (Object.keys(payload).length === 0) return true;
    const operation = (async () => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Save failed");
        const data = await res.json();
        if (data?.document) {
          setDoc((prev) => ({
            ...prev,
            updatedAt: data.document.updatedAt,
            wordCountActive: data.document.wordCountActive,
            wordCountInactive: data.document.wordCountInactive,
          }));
        }
        setSaveState("saved");
        return true;
      } catch {
        // Retain unsaved keys for retry on next edit
        pendingPatchRef.current = { ...payload, ...pendingPatchRef.current };
        setSaveState("error");
        return false;
      }
    })();
    saveInFlightRef.current = operation;
    const saved = await operation;
    if (saveInFlightRef.current === operation) saveInFlightRef.current = null;
    return saved;
  }, [doc.id]);

  const scheduleSave = useCallback(
    (patch: DocPatch, delayMs?: number) => {
      pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        void flushSave();
      }, delayMs ?? settings.autosaveDelayMs);
    },
    [flushSave, settings.autosaveDelayMs]
  );

  // Electron waits for these promises before destroying the writing window.
  useEffect(() => {
    const onBeforeClose = (event: Event) => {
      const pending = (event as CustomEvent<Promise<void>[]>).detail;
      pending.push((async () => {
        if (!await flushSave()) throw new Error("The latest manuscript changes could not be saved.");
      })());
    };
    window.addEventListener("onion:before-close", onBeforeClose);
    return () => window.removeEventListener("onion:before-close", onBeforeClose);
  }, [flushSave]);

  // Best-effort flush on unmount / unload
  useEffect(() => {
    const onUnload = () => {
      const payload = pendingPatchRef.current;
      if (Object.keys(payload).length > 0) {
        void fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });
      }
    };
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [doc.id]);

  // Shared prose and semantic-table extensions for both writing layers.
  const makeExtensions = useCallback(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        link: { openOnClick: false, autolink: true },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Highlight.configure({ multicolor: true }),
      Superscript,
      Subscript,
      TaskList,
      TaskItem.configure({ nested: true }),
      Typography,
      TableKit.configure({ table: { resizable: false } }),
    ],
    []
  );

  const inactiveExtensions = useMemo(() => makeExtensions(), [makeExtensions]);
  const activeExtensions = useMemo(() => makeExtensions(), [makeExtensions]);

  const inactiveEditor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: inactiveExtensions,
    content: initialDocument.inactiveContent,
    onCreate: ({ editor }) => {
      // Sync to exact ProseMirror-serialized HTML so ghost overlay structure matches 1:1
      setInactiveHtml(editor.getHTML());
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setInactiveHtml(html);
      scheduleSave({ inactiveContent: html });
    },
    onSelectionUpdate: () => setToolbarTick((t) => (t + 1) % 10000),
    onTransaction: () => setToolbarTick((t) => (t + 1) % 10000),
  });

  const activeEditor = useEditor({
    immediatelyRender: false,
    editable: true,
    extensions: activeExtensions,
    content: initialDocument.activeContent,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setActiveHtml(html);
      scheduleSave({ activeContent: html });
    },
    onSelectionUpdate: () => setToolbarTick((t) => (t + 1) % 10000),
    onTransaction: () => setToolbarTick((t) => (t + 1) % 10000),
  });

  // Keep imperative editable flag synchronized with sleep state
  useEffect(() => {
    if (!inactiveEditor) return;
    inactiveEditor.setEditable(isInactiveAwake, false);
  }, [inactiveEditor, isInactiveAwake]);

  const putInactiveToSleep = useCallback(() => {
    setIsInactiveAwake(false);
    if (!inactiveEditor?.isEditable) return;
    inactiveEditor.setEditable(false, false);
    inactiveEditor.commands.blur();
    const selection = window.getSelection();
    if (selection?.anchorNode && inactivePaneRef.current?.contains(selection.anchorNode)) {
      selection.removeAllRanges();
    }
    void flushSave();
  }, [inactiveEditor, flushSave]);

  const wakeInactivePane = useCallback(
    (clientX?: number, clientY?: number) => {
      if (!inactiveEditor) return;
      if (!isInactiveAwake) {
        setIsInactiveAwake(true);
        inactiveEditor.setEditable(true, false);
        requestAnimationFrame(() => {
          if (clientX !== undefined && clientY !== undefined) {
            const coords = inactiveEditor.view.posAtCoords({
              left: clientX,
              top: clientY,
            });
            if (coords && typeof coords.pos === "number") {
              inactiveEditor.commands.focus(coords.pos);
              return;
            }
          }
          inactiveEditor.commands.focus("end");
        });
      }
    },
    [inactiveEditor, isInactiveAwake]
  );

  // Strictly enforce: clicking anywhere outside the Inactive pane puts it back to sleep
  useEffect(() => {
    if (!isInactiveAwake) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (inactivePaneRef.current && target && !inactivePaneRef.current.contains(target)) {
        putInactiveToSleep();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        putInactiveToSleep();
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isInactiveAwake, putInactiveToSleep]);

  // Helper to update document option locally & persist
  const updateDocOption = useCallback(
    (patch: DocPatch, delayMs = 200) => {
      setDoc((prev) => ({ ...prev, ...patch }));
      scheduleSave(patch, delayMs);
    },
    [scheduleSave]
  );

  // Measure rendered onion ghost height so Active pane always extends beneath full ghost passage
  const hasGhostText = useMemo(
    () => extractPlainText(inactiveHtml).length > 0,
    [inactiveHtml]
  );
  const safeGhostHtml = useMemo(
    () => (hasGhostText ? prepareGhostHtml(inactiveHtml) : ""),
    [hasGhostText, inactiveHtml]
  );

  useEffect(() => {
    const el = ghostLayerRef.current;
    if (!el) {
      setGhostHeight(0);
      return;
    }
    const updateH = () => setGhostHeight(el.scrollHeight);
    updateH();
    const ro = new ResizeObserver(updateH);
    ro.observe(el);
    return () => ro.disconnect();
  }, [safeGhostHtml, doc.inactiveFont, doc.fontSize, doc.lineHeight, doc.splitRatio]);

  // Synchronized vertical scroll between Inactive and Active canvases
  const handlePaneScroll = useCallback(
    (source: "inactive" | "active") => {
      if (!doc.scrollSync) return;
      if (scrollGuardRef.current && scrollGuardRef.current !== source) return;
      const fromEl =
        source === "inactive"
          ? inactiveScrollRef.current
          : activeScrollRef.current;
      const toEl =
        source === "inactive"
          ? activeScrollRef.current
          : inactiveScrollRef.current;
      if (!fromEl || !toEl) return;

      scrollGuardRef.current = source;
      const maxFrom = fromEl.scrollHeight - fromEl.clientHeight;
      const maxTo = toEl.scrollHeight - toEl.clientHeight;
      if (maxFrom > 0 && maxTo > 0) {
        const directTarget = Math.min(fromEl.scrollTop, maxTo);
        toEl.scrollTop = directTarget;
      } else {
        toEl.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        if (scrollGuardRef.current === source) {
          scrollGuardRef.current = null;
        }
      });
    },
    [doc.scrollSync]
  );

  // Draggable vertical pane splitter
  useEffect(() => {
    if (!isResizingSplit) return;
    let latestRatio = doc.splitRatio;
    const onMove = (e: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      latestRatio = Math.round(Math.max(26, Math.min(68, rawPct)));
      setDoc((prev) => ({ ...prev, splitRatio: latestRatio }));
    };
    const onUp = () => {
      setIsResizingSplit(false);
      scheduleSave({ splitRatio: latestRatio }, 80);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [isResizingSplit, doc.splitRatio, scheduleSave]);

  const handleSaveMilestone = useCallback(
    async (label?: string) => {
      setPassBusy(true);
      try {
        await flushSave();
        const res = await fetch(`/api/documents/${doc.id}/snapshots`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: label || `Pass ${doc.passNumber} · Saved snapshot`,
            inactiveContent: inactiveHtml,
            activeContent: activeHtml,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setSnapshots(data.snapshots ?? []);
          showToast("Saved pass snapshot");
        }
      } finally {
        setPassBusy(false);
      }
    },
    [doc.id, doc.passNumber, flushSave, inactiveHtml, activeHtml, showToast]
  );

  // Global writer shortcuts inside editor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveMilestone();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
      } else if (e.altKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        updateDocOption({ onionVisible: !doc.onionVisible }, 120);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doc.onionVisible, handleSaveMilestone, updateDocOption]);

  const handleAdvancePass = async (opts: {
    label: string;
    keepActiveCopy: boolean;
  }) => {
    setPassBusy(true);
    try {
      putInactiveToSleep();
      const res = await fetch(`/api/documents/${doc.id}/advance-pass`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...opts,
          inactiveContent: inactiveHtml,
          activeContent: activeHtml,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const updated: SerializedDocument = data.document;
        setDoc(updated);
        setSnapshots(data.snapshots ?? []);
        setInactiveHtml(updated.inactiveContent);
        setActiveHtml(updated.activeContent);
        inactiveEditor?.commands.setContent(updated.inactiveContent, {
          emitUpdate: false,
        });
        activeEditor?.commands.setContent(updated.activeContent, {
          emitUpdate: false,
        });
        pendingPatchRef.current = {};
        setSaveState("saved");
        setAdvanceOpen(false);
        showToast(`Now drafting Pass ${updated.passNumber}`);
        activeEditor?.commands.focus("start");
      }
    } finally {
      setPassBusy(false);
    }
  };

  const handleRestoreSnapshot = async (snapshotId: string) => {
    setPassBusy(true);
    try {
      putInactiveToSleep();
      const res = await fetch(
        `/api/documents/${doc.id}/snapshots/${snapshotId}/restore`,
        { method: "POST" }
      );
      if (res.ok) {
        const data = await res.json();
        const updated: SerializedDocument = data.document;
        setDoc(updated);
        setSnapshots(data.snapshots ?? []);
        setInactiveHtml(updated.inactiveContent);
        setActiveHtml(updated.activeContent);
        inactiveEditor?.commands.setContent(updated.inactiveContent, {
          emitUpdate: false,
        });
        activeEditor?.commands.setContent(updated.activeContent, {
          emitUpdate: false,
        });
        pendingPatchRef.current = {};
        setSaveState("saved");
        setHistoryOpen(false);
        showToast(`Restored Pass ${updated.passNumber} (backup saved)`);
      }
    } finally {
      setPassBusy(false);
    }
  };

  const handleTraceForward = async () => {
    if (!activeEditor || !inactiveEditor) return;
    setPassBusy(true);
    setCloneError("");
    try {
      putInactiveToSleep();
      if (!await flushSave()) throw new Error("Save the latest changes before tracing forward.");
      const source = inactiveEditor.getHTML();
      if (!activeEditor.isEmpty) {
        const response = await fetch(`/api/documents/${doc.id}/snapshots`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: "Before Trace Forward", inactiveContent: source, activeContent: activeEditor.getHTML() }) });
        if (!response.ok) throw new Error("The backup could not be saved. Your active draft has been kept.");
        setSnapshots((await response.json()).snapshots);
      }
      activeEditor.commands.setContent(source);
      setActiveHtml(activeEditor.getHTML());
      scheduleSave({ activeContent: activeEditor.getHTML() }, 0);
      if (!await flushSave()) throw new Error("The traced draft is still open. Please retry saving.");
      setCloneOpen(false);
      activeEditor.commands.focus("start");
      showToast("Reference traced into the active draft. The original is untouched.");
    } catch (error) { const message = error instanceof Error ? error.message : "Could not trace the draft."; setCloneError(message); showToast(message); }
    finally { setPassBusy(false); }
  };

  const handleSwapPanes = () => {
    putInactiveToSleep();
    const nextInactive = activeHtml;
    const nextActive = inactiveHtml;
    setInactiveHtml(nextInactive);
    setActiveHtml(nextActive);
    inactiveEditor?.commands.setContent(nextInactive, { emitUpdate: false });
    activeEditor?.commands.setContent(nextActive, { emitUpdate: false });
    scheduleSave(
      { inactiveContent: nextInactive, activeContent: nextActive },
      60
    );
  };

  const commitTitle = () => {
    const clean = titleDraft.trim() || "Untitled";
    setTitleDraft(clean);
    if (clean !== doc.title) {
      updateDocOption({ title: clean }, 80);
    }
  };


  const activeWords = useMemo(() => countWords(activeHtml), [activeHtml]);
  const activeChars = useMemo(() => countChars(activeHtml), [activeHtml]);
  const inactiveWords = useMemo(() => countWords(inactiveHtml), [inactiveHtml]);

  const ratioMeta =
    ASPECT_RATIO_PRESETS.find((p) => p.id === settings.aspectRatio) ??
    ASPECT_RATIO_PRESETS[0];

  const proseVars = {
    "--doc-font-size": `${doc.fontSize}px`,
    "--doc-line-height": String(doc.lineHeight),
  } as React.CSSProperties;

  return (
    <DesktopFrame>
      <div className="editor-shell relative flex h-full w-full flex-col overflow-hidden">
        {/* Top Window Titlebar */}
        <header className="onion-titlebar editor-chrome flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <Link
              href="/"
              onClick={() => void flushSave()}
              title="Back to Home Menu"
              className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-transparent px-2 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-hairline)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <OnionLogo size={17} className="text-[var(--ink-primary)]" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            <span className="h-4 w-px shrink-0 bg-[var(--border-hairline)]" />

            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                } else if (e.key === "Escape") {
                  setTitleDraft(doc.title);
                  e.currentTarget.blur();
                }
              }}
              aria-label="Manuscript title"
              maxLength={180}
              className="editor-title-input h-8 min-w-0 flex-1 max-w-xs truncate rounded-[var(--radius-sm)] border border-transparent bg-transparent px-2 text-[13.5px] font-semibold tracking-tight text-[var(--ink-primary)] outline-none transition-colors hover:border-[var(--border-hairline)] focus:border-[var(--accent)] focus:bg-[var(--surface-card)]"
              style={{ fontFamily: "var(--font-display)" }}
            />

            <span
              className="hidden shrink-0 items-center gap-1 whitespace-nowrap text-[10.5px] text-[var(--ink-muted)] md:inline-flex"
              style={{ fontFamily: "var(--font-mono-ui)" }}
              title="Automatic PostgreSQL sync status"
            >
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin text-[var(--accent)]" />
                  <span>Saving</span>
                </>
              ) : saveState === "error" ? (
                <button
                  type="button"
                  onClick={() => void flushSave()}
                  className="text-[var(--status-danger)] underline"
                >
                  Retry save
                </button>
              ) : (
                <>
                  <Check className="h-3 w-3 text-[var(--status-saved)]" />
                  <span>Saved</span>
                </>
              )}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAdvanceOpen(true)}
              title="Archive current pair and promote Active draft into Inactive ghost sheet"
              className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--accent-soft)] px-2.5 text-[11.5px] font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>Pass {doc.passNumber}</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              title="Pass history & milestones"
              aria-label="Open pass history"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <History className="h-3.5 w-3.5" />
            </button>

            <button type="button" className="trace-forward-button" aria-label="Trace Forward: copy reference to active draft" title="Trace Forward — copy the reference into your active draft" disabled={passBusy || !hasGhostText} onClick={() => activeEditor?.isEmpty ? void handleTraceForward() : (setCloneError(""), setCloneOpen(true))}><Copy size={14} /><span>Trace Forward</span></button>
            <ExportMenu docId={doc.id} title={doc.title} beforeExport={flushSave} />
            <FullscreenControl />

            <AspectRatioDropdown />
            <ThemeDropdown compactLabel />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Studio Settings"
              aria-label="Open Studio Settings"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>
        <div className="onion-titlebar-accent shrink-0" />

        {/* Simplified Rich-Text Toolbar + Onion Skin Softness Controls */}
        <EditorToolbar
          editor={activeEditor}
          fontSize={doc.fontSize}
          lineHeight={doc.lineHeight}
          onionSoftness={doc.onionSoftness}
          onionTint={doc.onionTint}
          onionVisible={doc.onionVisible}
          onionAlignment={doc.onionAlignment}
          scrollSync={doc.scrollSync}
          findOpen={findOpen}
          onChangeFontSize={(sz) => updateDocOption({ fontSize: sz }, 180)}
          onChangeLineHeight={(lh) => updateDocOption({ lineHeight: lh }, 180)}
          onChangeSoftness={(val) =>
            updateDocOption({ onionSoftness: val, onionVisible: true }, 140)
          }
          onChangeTint={(tint: OnionTintId) =>
            updateDocOption({ onionTint: tint }, 120)
          }
          onToggleVisible={() =>
            updateDocOption({ onionVisible: !doc.onionVisible }, 100)
          }
          onChangeAlignment={(alignment: OnionAlignmentId) =>
            updateDocOption({ onionAlignment: alignment, onionVisible: true }, 100)
          }
          onToggleScrollSync={() =>
            updateDocOption({ scrollSync: !doc.scrollSync }, 100)
          }
          onToggleFind={() => setFindOpen((f) => !f)}
        />

        {/* Dual-Pane Recursive Workspace */}
        <div
          ref={splitContainerRef}
          className={`writing-panes relative flex min-h-0 flex-1 flex-col md:flex-row ${
            isResizingSplit ? "select-none cursor-col-resize" : ""
          }`}
        >
          {/* ================= LEFT PANE: INACTIVE (GHOST SOURCE) ================= */}
          <section
            ref={inactivePaneRef}
            data-testid="inactive-pane"
            data-state={isInactiveAwake ? "awake" : "sleeping"}
            aria-label="Inactive ghost source pane"
            style={{ "--split-basis": `${doc.splitRatio}%` } as React.CSSProperties}
            className={`writing-pane writing-pane-reference relative flex h-1/2 min-h-0 w-full flex-col overflow-hidden transition-colors duration-200 md:h-full md:w-[calc(var(--split-basis)-0.5px)] md:shrink-0 ${
              isInactiveAwake
                ? "bg-[var(--pane-inactive-awake-bg)] ring-1 ring-inset ring-[var(--border-awake)]"
                : "bg-[var(--pane-inactive-sleep-bg)]"
            }`}
          >
            {/* Inactive Pane Header */}
            <div
              className={`pane-header flex shrink-0 items-center justify-between gap-2 border-b transition-colors ${
                isInactiveAwake
                  ? "border-[var(--wake-border)] bg-[var(--pane-header-awake)]"
                  : "border-[var(--border-hairline)] bg-[var(--pane-header-sleep)]"
              }`}
            >
              <div className="pane-title-group">
                <span className="pane-number" aria-hidden="true">01</span>
                <div className="pane-labels"><span className="pane-name">Inactive</span><span className="pane-role">Reference layer</span></div>

                {isInactiveAwake ? (
                  <button
                    type="button"
                    onClick={putInactiveToSleep}
                    title="Click outside or press Esc to lock"
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--wake-border)] bg-[var(--wake-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--wake-ink)] transition-opacity hover:opacity-85"
                  >
                    <LockOpen className="h-2.5 w-2.5 shrink-0" />
                    <span>Editing</span>
                  </button>
                ) : settings.showSleepHint ? (
                  <span
                    title="Double-click pane to unlock"
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[var(--sleep-badge-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--sleep-badge-ink)]"
                  >
                    <Lock className="h-2.5 w-2.5 shrink-0" />
                    <span>Asleep</span>
                  </span>
                ) : (
                  <Lock
                    className="h-3 w-3 text-[var(--ink-muted)]"
                    aria-label="Asleep"
                  />
                )}
              </div>

              <FontPicker
                compact
                prefix="Font"
                value={doc.inactiveFont}
                onChange={(font) => updateDocOption({ inactiveFont: font }, 100)}
                title="Change Inactive pane & onion skin ghost font"
                align="right"
                widthClass="w-36"
                stopMouseDown={isInactiveAwake}
              />
            </div>

            {/* Contextual Source Formatting Rail (only shown while Inactive pane is awake) */}
            {isInactiveAwake && <InactiveAwakeToolbar editor={inactiveEditor} />}

            {/* Inactive Scrollable Sheet */}
            <div
              ref={inactiveScrollRef}
              onScroll={() => handlePaneScroll("inactive")}
              onDoubleClick={(e) => {
                if (!isInactiveAwake) {
                  e.preventDefault();
                  wakeInactivePane(e.clientX, e.clientY);
                }
              }}
              onKeyDown={(e) => {
                if (!isInactiveAwake) {
                  e.preventDefault();
                }
              }}
              onPaste={(e) => {
                if (!isInactiveAwake) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => {
                if (!isInactiveAwake) {
                  e.preventDefault();
                }
              }}
              className={`editor-page-surface onion-scroll onion-pane-scroll relative min-h-0 flex-1 overflow-y-auto ${
                isInactiveAwake ? "cursor-text" : "cursor-default"
              }`}
            >
              <div
                style={{
                  ...proseVars,
                  fontFamily: getFontCssFamily(doc.inactiveFont),
                  minHeight: "100%",
                }}
                onClick={(e) => {
                  if (isInactiveAwake && e.target === e.currentTarget) {
                    inactiveEditor?.commands.focus("end");
                  }
                }}
                data-testid="inactive-editor-layer"
                className={`onion-prose onion-reference-text mx-auto w-full max-w-[680px] px-8 pt-12 pb-14 sm:px-11 sm:pt-12 sm:pb-14 ${
                  isInactiveAwake
                    ? "onion-inactive-awake"
                    : "onion-inactive-sleeping"
                }`}
              >
                <EditorContent editor={inactiveEditor} />
              </div>

              {/* Locking only changes editability. Reference text is never veiled or softened. */}
            </div>
          </section>

          {/* ================= DRAGGABLE CENTER SPLITTER ================= */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panes"
            title="Drag to resize panes · Double-click to reset 50/50"
            onPointerDown={(e) => {
              e.preventDefault();
              putInactiveToSleep();
              setIsResizingSplit(true);
            }}
            onDoubleClick={() => {
              updateDocOption({ splitRatio: 50 }, 80);
            }}
            className="group relative z-20 h-px w-full shrink-0 bg-[var(--border-hairline)] md:h-full md:w-px md:cursor-col-resize"
          >
            <div className="hidden md:absolute md:inset-y-0 md:-left-1.5 md:-right-1.5 md:flex md:items-center md:justify-center">
              <div className="h-10 w-1 rounded-full bg-[var(--border-strong)] opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>

          {/* ================= RIGHT PANE: ACTIVE + UNTOUCHABLE ONION SKIN ================= */}
          <section
            data-testid="active-pane"
            aria-label="Active writing pane with onion skin overlay"
            className="writing-pane writing-pane-active relative flex h-1/2 min-h-0 flex-1 flex-col overflow-hidden bg-[var(--pane-active-bg)] md:h-full"
          >
            {/* Active Pane Header */}
            <div className="pane-header flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--pane-header-active)]">
              <div className="pane-title-group">
                <span className="pane-number pane-number-active" aria-hidden="true">02</span>
                <div className="pane-labels"><span className="pane-name">Active</span><span className="pane-role">Current draft</span></div>
              </div>

              <FontPicker
                compact
                prefix="Font"
                value={doc.activeFont}
                onChange={(font) => updateDocOption({ activeFont: font }, 100)}
                title="Change Active pane drafting font"
                align="right"
                widthClass="w-36"
                stopMouseDown
              />
            </div>

            {/* Find & Replace Bar (strictly Active pane) */}
            <FindReplaceBar
              open={findOpen}
              editor={activeEditor}
              onClose={() => setFindOpen(false)}
            />

            {/* Unified Scroll Canvas stacking Layer 0 (Untouchable Onion Skin) beneath Layer 1 (Active Editor) */}
            <div
              ref={activeScrollRef}
              onScroll={() => handlePaneScroll("active")}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  activeEditor?.commands.focus("end");
                }
              }}
              className="editor-page-surface onion-scroll onion-pane-scroll relative min-h-0 flex-1 cursor-text overflow-y-auto"
            >
              <div
                style={proseVars}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    activeEditor?.commands.focus("end");
                  }
                }}
                className="mx-auto w-full max-w-[680px] px-8 pt-12 pb-14 sm:px-11 sm:pt-12 sm:pb-14"
              >
                <div
                  className="relative"
                  style={{
                    minHeight: `${Math.max(460, ghostHeight + 80)}px`,
                  }}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) {
                      activeEditor?.commands.focus("end");
                    }
                  }}
                >
                  {/* LAYER 0: UNTOUCHABLE ONION SKIN GHOST OVERLAY */}
                  <OnionGhostLayer
                    ref={ghostLayerRef}
                    html={safeGhostHtml}
                    font={doc.inactiveFont}
                    fontSize={doc.fontSize}
                    lineHeight={doc.lineHeight}
                    softness={doc.onionSoftness}
                    tint={doc.onionTint}
                    visible={doc.onionVisible}
                    alignment={doc.onionAlignment}
                  />

                  {/* LAYER 1: ACTIVE TRANSPARENT FOREGROUND RICH-TEXT EDITOR */}
                  <div
                    data-testid="active-editor-layer"
                    style={{
                      fontFamily: getFontCssFamily(doc.activeFont),
                      minHeight: `${Math.max(460, ghostHeight + 80)}px`,
                    }}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        activeEditor?.commands.focus("end");
                      }
                    }}
                    className="onion-prose onion-active-editor relative z-[2] bg-transparent"
                  >
                    <EditorContent editor={activeEditor} />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Minimal Status Footer */}
        {settings.showWordCount && (
          <footer
            className="editor-statusbar flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-4 text-[10.5px] text-[var(--ink-muted)]"
            style={{ fontFamily: "var(--font-mono-ui)" }}
          >
            <div className="flex min-w-0 items-center gap-3 truncate tabular-nums">
              <span>Inactive: {inactiveWords.toLocaleString()}w</span>
              <span className="opacity-40">·</span>
              <span className="text-[var(--ink-secondary)]">
                Active: {activeWords.toLocaleString()}w ·{" "}
                {activeChars.toLocaleString()}c
              </span>
            </div>

            <div className="hidden shrink-0 items-center sm:flex">
              <MindfulMessage compact />
              <span>{ratioMeta.label}</span>
            </div>
          </footer>
        )}

        {/* Toast confirmation */}
        {toast && (
          <div className="pointer-events-none absolute bottom-10 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-popover)] px-4 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] shadow-lg">
            {toast}
          </div>
        )}

        {cloneOpen && <div className="trace-dialog-backdrop" role="presentation"><section className="trace-dialog" role="dialog" aria-modal="true" aria-labelledby="trace-title"><Copy size={22} /><h2 id="trace-title">Trace the reference forward?</h2><p>This copies the inactive pane into the active pane, including its formatting. Your reference stays untouched. The current active draft will be saved in Pass History before it is replaced.</p>{cloneError && <p role="alert" className="export-error">{cloneError}</p>}<div><button type="button" className="studio-button" disabled={passBusy} onClick={() => setCloneOpen(false)}>Keep writing</button><button type="button" className="studio-button studio-button-primary" disabled={passBusy} onClick={() => void handleTraceForward()}>{passBusy ? "Saving backup…" : "Save backup & trace"}</button></div></section></div>}
        {/* Drawers & Modals */}
        <AdvancePassModal
          open={advanceOpen}
          passNumber={doc.passNumber}
          activeWordCount={activeWords}
          busy={passBusy}
          onClose={() => setAdvanceOpen(false)}
          onConfirm={(opts) => void handleAdvancePass(opts)}
          onSwapPanes={handleSwapPanes}
        />

        <PassHistoryDrawer
          open={historyOpen}
          passNumber={doc.passNumber}
          snapshots={snapshots}
          busy={passBusy}
          onClose={() => setHistoryOpen(false)}
          onSaveMilestone={(label) => void handleSaveMilestone(label)}
          onRestore={(snapId) => void handleRestoreSnapshot(snapId)}
        />

        <SettingsDrawer
          onApplyThemeFontsToCurrentDoc={(activeFont, inactiveFont) => {
            updateDocOption({ activeFont, inactiveFont }, 80);
          }}
        />
      </div>
    </DesktopFrame>
  );
}
