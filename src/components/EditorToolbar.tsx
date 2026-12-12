"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type {} from "@tiptap/starter-kit";
import type {} from "@tiptap/extension-text-align";
import type {} from "@tiptap/extension-highlight";
import type {} from "@tiptap/extension-superscript";
import type {} from "@tiptap/extension-subscript";
import type {} from "@tiptap/extension-task-list";
import type {} from "@tiptap/extension-task-item";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronDown,
  Code,
  Eye,
  EyeOff,
  Highlighter,
  Indent,
  Italic,
  Link2,
  Layers,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Outdent,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Search,
  SlidersHorizontal,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Undo2,
  Unlink2,
} from "lucide-react";
import {
  HIGHLIGHT_SWATCHES,
  LINE_HEIGHT_OPTIONS,
  ONION_ALIGNMENT_OPTIONS,
  ONION_TINT_PRESETS,
  TYPOGRAPHIC_SYMBOLS,
  computeOnionOptics,
  type OnionAlignmentId,
  type OnionTintId,
} from "@/lib/constants";
import { ExtraFormattingTools } from "./ExtraFormattingTools";
import { GhostAlignIcon } from "./GhostAlignIcon";

interface EditorToolbarProps {
  editor: Editor | null;
  fontSize: number;
  lineHeight: number;
  onionSoftness: number;
  onionTint: string;
  onionVisible: boolean;
  onionAlignment: OnionAlignmentId;
  scrollSync: boolean;
  findOpen: boolean;
  onChangeFontSize: (size: number) => void;
  onChangeLineHeight: (lh: number) => void;
  onChangeSoftness: (val: number) => void;
  onChangeTint: (tint: OnionTintId) => void;
  onToggleVisible: () => void;
  onChangeAlignment: (alignment: OnionAlignmentId) => void;
  onToggleScrollSync: () => void;
  onToggleFind: () => void;
}

function ToolBtn({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] transition-colors disabled:opacity-35 ${
        active
          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      }`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-4 w-px shrink-0 bg-[var(--border-hairline)]"
    />
  );
}

export function EditorToolbar({
  editor,
  fontSize,
  lineHeight,
  onionSoftness,
  onionTint,
  onionVisible,
  onionAlignment,
  scrollSync,
  findOpen,
  onChangeFontSize,
  onChangeLineHeight,
  onChangeSoftness,
  onChangeTint,
  onToggleVisible,
  onChangeAlignment,
  onToggleScrollSync,
  onToggleFind,
}: EditorToolbarProps) {
  const [openMenu, setOpenMenu] = useState<
    | null
    | "block"
    | "highlight"
    | "align"
    | "spacing"
    | "symbols"
    | "ghost-align"
    | "optics"
  >(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const currentBlockLabel = editor?.isActive("heading", { level: 1 })
    ? "Heading 1"
    : editor?.isActive("heading", { level: 2 })
      ? "Heading 2"
      : editor?.isActive("heading", { level: 3 })
        ? "Heading 3"
        : "Normal";

  const currentAlignIcon = editor?.isActive({ textAlign: "center" }) ? (
    <AlignCenter className="h-3.5 w-3.5" />
  ) : editor?.isActive({ textAlign: "right" }) ? (
    <AlignRight className="h-3.5 w-3.5" />
  ) : editor?.isActive({ textAlign: "justify" }) ? (
    <AlignJustify className="h-3.5 w-3.5" />
  ) : (
    <AlignLeft className="h-3.5 w-3.5" />
  );

  const optics = computeOnionOptics(onionSoftness);
  const activeGhostAlign =
    ONION_ALIGNMENT_OPTIONS.find((o) => o.id === onionAlignment) ??
    ONION_ALIGNMENT_OPTIONS[0];

  const canIndent =
    editor?.can().sinkListItem("listItem") ||
    editor?.can().sinkListItem("taskItem") ||
    false;
  const canOutdent =
    editor?.can().liftListItem("listItem") ||
    editor?.can().liftListItem("taskItem") ||
    false;

  const handleIndent = () => {
    if (!editor) return;
    if (editor.can().sinkListItem("taskItem")) {
      editor.chain().focus().sinkListItem("taskItem").run();
    } else if (editor.can().sinkListItem("listItem")) {
      editor.chain().focus().sinkListItem("listItem").run();
    }
  };

  const handleOutdent = () => {
    if (!editor) return;
    if (editor.can().liftListItem("taskItem")) {
      editor.chain().focus().liftListItem("taskItem").run();
    } else if (editor.can().liftListItem("listItem")) {
      editor.chain().focus().liftListItem("listItem").run();
    }
  };

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Formatting toolbar"
      className="editor-toolbar"
    >
      {/* Active-draft formatting, separate from onion-skin controls. */}
      <div className="format-tools">
        <ToolBtn
          title="Undo (Ctrl/⌘+Z)"
          disabled={!editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Redo (Ctrl/⌘+Shift+Z)"
          disabled={!editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </ToolBtn>

        <Sep />

        {/* Block Style Dropdown */}
        <div className="relative">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpenMenu(openMenu === "block" ? null : "block")}
            title="Paragraph & heading style"
            className="inline-flex h-7 w-[92px] items-center justify-between gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px] font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            <span className="truncate">{currentBlockLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
          </button>
          {openMenu === "block" && (
            <div className="absolute left-0 top-full z-50 mt-1 w-44 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1 shadow-xl">
              {[
                {
                  label: "Normal text",
                  cls: "text-[13px]",
                  active: currentBlockLabel === "Normal",
                  run: () => editor?.chain().focus().setParagraph().run(),
                },
                {
                  label: "Heading 1",
                  cls: "text-[17px] font-semibold tracking-tight",
                  active: currentBlockLabel === "Heading 1",
                  run: () =>
                    editor?.chain().focus().toggleHeading({ level: 1 }).run(),
                },
                {
                  label: "Heading 2",
                  cls: "text-[14.5px] font-semibold",
                  active: currentBlockLabel === "Heading 2",
                  run: () =>
                    editor?.chain().focus().toggleHeading({ level: 2 }).run(),
                },
                {
                  label: "Heading 3",
                  cls: "text-[13px] font-semibold",
                  active: currentBlockLabel === "Heading 3",
                  run: () =>
                    editor?.chain().focus().toggleHeading({ level: 3 }).run(),
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    item.run();
                    setOpenMenu(null);
                  }}
                  className={`block w-full rounded-[var(--radius-sm)] px-2.5 py-1.5 text-left transition-colors ${
                    item.active
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                  } ${item.cls}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Font size stepper */}
        <div className="ml-1 inline-flex h-7 items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          <button
            type="button"
            title="Decrease text size"
            aria-label="Decrease text size"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChangeFontSize(Math.max(13, fontSize - 1))}
            className="inline-flex h-full w-6 items-center justify-center text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            −
          </button>
          <span
            className="w-7 text-center text-[11px] font-medium tabular-nums text-[var(--ink-primary)]"
            style={{ fontFamily: "var(--font-mono-ui)" }}
            title="Manuscript font size (px)"
          >
            {fontSize}
          </span>
          <button
            type="button"
            title="Increase text size"
            aria-label="Increase text size"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChangeFontSize(Math.min(30, fontSize + 1))}
            className="inline-flex h-full w-6 items-center justify-center text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            +
          </button>
        </div>

        <Sep />

        {/* Core Inline Marks */}
        <ToolBtn
          title="Bold (Ctrl/⌘+B)"
          active={Boolean(editor?.isActive("bold"))}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Italic (Ctrl/⌘+I)"
          active={Boolean(editor?.isActive("italic"))}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Underline (Ctrl/⌘+U)"
          active={Boolean(editor?.isActive("underline"))}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <Underline className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Strikethrough (Ctrl/⌘+Shift+X)"
          active={Boolean(editor?.isActive("strike"))}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Inline Code"
          active={Boolean(editor?.isActive("code"))}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code className="h-3.5 w-3.5" />
        </ToolBtn>

        {/* Highlight Popover */}
        <div className="relative">
          <ToolBtn
            title="Text highlight wash"
            active={Boolean(editor?.isActive("highlight"))}
            onClick={() =>
              setOpenMenu(openMenu === "highlight" ? null : "highlight")
            }
          >
            <Highlighter className="h-3.5 w-3.5" />
          </ToolBtn>
          {openMenu === "highlight" && (
            <div className="absolute left-0 top-full z-50 mt-1 flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-2 shadow-xl">
              {HIGHLIGHT_SWATCHES.map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor
                      ?.chain()
                      .focus()
                      .toggleHighlight({ color: sw.color })
                      .run();
                    setOpenMenu(null);
                  }}
                  className="h-5 w-5 rounded-full border border-black/15 transition-transform hover:scale-110"
                  style={{ backgroundColor: sw.color }}
                />
              ))}
              <button
                type="button"
                title="Remove highlight"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor?.chain().focus().unsetHighlight().run();
                  setOpenMenu(null);
                }}
                className="ml-0.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              >
                None
              </button>
            </div>
          )}
        </div>

        <ToolBtn
          title="Superscript"
          active={Boolean(editor?.isActive("superscript"))}
          onClick={() => editor?.chain().focus().toggleSuperscript().run()}
        >
          <Superscript className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Subscript"
          active={Boolean(editor?.isActive("subscript"))}
          onClick={() => editor?.chain().focus().toggleSubscript().run()}
        >
          <Subscript className="h-3.5 w-3.5" />
        </ToolBtn>

        <Sep />

        {/* Alignment dropdown */}
        <div className="relative">
          <button
            type="button"
            title="Text alignment"
            aria-label="Text alignment"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpenMenu(openMenu === "align" ? null : "align")}
            className="inline-flex h-7 items-center gap-0.5 rounded-[var(--radius-sm)] px-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            {currentAlignIcon}
            <ChevronDown className="h-2.5 w-2.5 text-[var(--ink-muted)]" />
          </button>
          {openMenu === "align" && (
            <div className="absolute left-0 top-full z-50 mt-1 flex items-center gap-0.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1 shadow-xl">
              {[
                { val: "left", icon: <AlignLeft className="h-3.5 w-3.5" />, label: "Align left" },
                { val: "center", icon: <AlignCenter className="h-3.5 w-3.5" />, label: "Align center" },
                { val: "right", icon: <AlignRight className="h-3.5 w-3.5" />, label: "Align right" },
                { val: "justify", icon: <AlignJustify className="h-3.5 w-3.5" />, label: "Justify" },
              ].map((a) => (
                <ToolBtn
                  key={a.val}
                  title={a.label}
                  active={Boolean(editor?.isActive({ textAlign: a.val }))}
                  onClick={() => {
                    editor?.chain().focus().setTextAlign(a.val).run();
                    setOpenMenu(null);
                  }}
                >
                  {a.icon}
                </ToolBtn>
              ))}
            </div>
          )}
        </div>

        {/* Lists & Structure */}
        <ToolBtn
          title="Bulleted list"
          active={Boolean(editor?.isActive("bulletList"))}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Numbered list"
          active={Boolean(editor?.isActive("orderedList"))}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Checklist"
          active={Boolean(editor?.isActive("taskList"))}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        >
          <ListChecks className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Decrease list indent"
          disabled={!canOutdent}
          onClick={handleOutdent}
        >
          <Outdent className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Increase list indent"
          disabled={!canIndent}
          onClick={handleIndent}
        >
          <Indent className="h-3.5 w-3.5" />
        </ToolBtn>

        <Sep />

        <ToolBtn
          title="Blockquote"
          active={Boolean(editor?.isActive("blockquote"))}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          title="Insert horizontal line divider"
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-3.5 w-3.5" />
        </ToolBtn>

        {/* Typographic symbol insert popover */}
        <div className="relative">
          <ToolBtn
            title="Insert typographic symbol (—, …, ⁂, §)"
            active={openMenu === "symbols"}
            onClick={() =>
              setOpenMenu(openMenu === "symbols" ? null : "symbols")
            }
          >
            <span className="text-[12.5px] font-semibold leading-none">—</span>
          </ToolBtn>
          {openMenu === "symbols" && (
            <div className="absolute left-0 top-full z-50 mt-1 grid w-48 grid-cols-4 gap-1 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1.5 shadow-xl">
              {TYPOGRAPHIC_SYMBOLS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  title={item.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor?.chain().focus().insertContent(item.symbol).run();
                    setOpenMenu(null);
                  }}
                  className="flex h-8 items-center justify-center rounded-[var(--radius-sm)] text-[14px] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                >
                  {item.symbol}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Line spacing dropdown */}
        <div className="relative">
          <ToolBtn
            title={`Line spacing (${lineHeight}×)`}
            active={openMenu === "spacing"}
            onClick={() =>
              setOpenMenu(openMenu === "spacing" ? null : "spacing")
            }
          >
            <Pilcrow className="h-3.5 w-3.5" />
          </ToolBtn>
          {openMenu === "spacing" && (
            <div className="absolute left-0 top-full z-50 mt-1 w-36 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1 shadow-xl">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Line Spacing
              </div>
              {LINE_HEIGHT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChangeLineHeight(opt.value);
                    setOpenMenu(null);
                  }}
                  className={`block w-full rounded-[var(--radius-sm)] px-2 py-1 text-left text-[12px] ${
                    Math.abs(lineHeight - opt.value) < 0.04
                      ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <ExtraFormattingTools editor={editor} />
        <ToolBtn
          title="Clear formatting"
          onClick={() =>
            editor?.chain().focus().clearNodes().unsetAllMarks().run()
          }
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </ToolBtn>

        <ToolBtn
          title="Find & replace in Active pane (Ctrl/⌘+F)"
          active={findOpen}
          onClick={onToggleFind}
        >
          <Search className="h-3.5 w-3.5" />
        </ToolBtn>
      </div>

      <div className="ghost-strip">
        <div className="ghost-strip-label"><Layers /><span>ONION SKIN</span><span>Active-pane overlay</span></div>
        <div className="ghost-controls">
        <button
          type="button"
          onClick={onToggleVisible}
          title={
            onionVisible
              ? "Hide onion skin overlay (Alt+G)"
              : "Show onion skin overlay (Alt+G)"
          }
          aria-label={onionVisible ? "Hide ghost overlay" : "Show ghost overlay"}
          aria-pressed={onionVisible}
          className={`inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
            onionVisible
              ? "text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              : "text-[var(--ink-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          }`}
        >
          {onionVisible ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
        </button>

        <label className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
          <span className="whitespace-nowrap" title="Softens only the ghost in the Active pane. Reference text stays crisp.">Ghost softness</span>
          <input
            type="range"
            min={0}
            max={100}
            value={onionSoftness}
            disabled={!onionVisible}
            aria-label="Onion skin softness"
            data-testid="ghost-softness-slider"
            aria-valuetext={`${onionSoftness}% ghost softness`}
            onChange={(e) => onChangeSoftness(Number(e.target.value))}
            className="onion-range w-16 disabled:opacity-40 xl:w-20"
          />
          <span
            className="w-8 text-right text-[10.5px] tabular-nums text-[var(--ink-muted)]"
            style={{ fontFamily: "var(--font-mono-ui)" }}
          >
            {onionVisible ? `${onionSoftness}%` : "Off"}
          </span>
        </label>

        <span
          aria-hidden="true"
          className="h-3.5 w-px shrink-0 bg-[var(--border-hairline)]"
        />

        {/* Direct 5-option Ghost Text Alignment selector */}
        <div className="relative">
          <button
            type="button"
            disabled={!onionVisible}
            onClick={() =>
              setOpenMenu(openMenu === "ghost-align" ? null : "ghost-align")
            }
            aria-expanded={openMenu === "ghost-align"}
            aria-haspopup="listbox"
            aria-label="Ghost text alignment"
            title={`Ghost text alignment: ${activeGhostAlign.label}`}
            className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${
              openMenu === "ghost-align"
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <GhostAlignIcon alignment={activeGhostAlign.id} />
            <span className="hidden sm:inline">{activeGhostAlign.label}</span>
            <ChevronDown className="h-2.5 w-2.5 text-[var(--ink-muted)]" />
          </button>

          {openMenu === "ghost-align" && (
            <div
              role="listbox"
              aria-label="Ghost text alignment options"
              className="absolute right-0 top-full z-50 mt-2 w-44 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1 shadow-xl"
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                Ghost Alignment
              </div>
              {ONION_ALIGNMENT_OPTIONS.map((opt) => {
                const selected = onionAlignment === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChangeAlignment(opt.id);
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[12px] transition-colors ${
                      selected
                        ? "bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <GhostAlignIcon
                        alignment={opt.id}
                        className={`h-3.5 w-3.5 shrink-0 ${
                          selected ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                        }`}
                      />
                      <span>{opt.label}</span>
                    </span>
                    {selected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpenMenu(openMenu === "optics" ? null : "optics")}
          title="Ghost alignment, tint, and scroll sync"
          aria-label="Onion skin optical settings"
          className={`inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
            openMenu === "optics"
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
        </button>

        {openMenu === "optics" && (
          <div className="absolute right-0 top-full z-50 mt-2 w-68 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-3.5 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                Onion Skin Optics
              </span>
              <span
                className="text-[10.5px] tabular-nums text-[var(--ink-muted)]"
                style={{ fontFamily: "var(--font-mono-ui)" }}
              >
                {optics.clarityPct}% ink · {optics.blurPx}px blur
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)]">
                  Ghost Text Alignment
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {ONION_ALIGNMENT_OPTIONS.map((opt) => {
                    const selected = onionAlignment === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeAlignment(opt.id)}
                        className={`flex items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-[11.5px] transition-colors ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]"
                            : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <GhostAlignIcon
                            alignment={opt.id}
                            className={
                              selected
                                ? "h-3.5 w-3.5 text-[var(--accent)]"
                                : "h-3.5 w-3.5 text-[var(--ink-muted)]"
                            }
                          />
                          <span>{opt.label}</span>
                        </span>
                        {selected && (
                          <Check className="h-3 w-3 text-[var(--accent)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)]">
                  Ghost Ink Tint
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ONION_TINT_PRESETS.map((tint) => {
                    const selected = onionTint === tint.id;
                    return (
                      <button
                        key={tint.id}
                        type="button"
                        onClick={() => onChangeTint(tint.id as OnionTintId)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]"
                            : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: tint.swatch }}
                        />
                        <span>{tint.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-2.5">
                <button
                  type="button"
                  onClick={onToggleScrollSync}
                  className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-1.5 py-1 text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {scrollSync ? (
                      <Link2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                    ) : (
                      <Unlink2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    )}
                    <span>Sync Pane Scrolling</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      scrollSync
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {scrollSync ? "ON" : "OFF"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

/**
 * Slim formatting rail docked strictly inside the Inactive pane whenever
 * the writer double-clicks to awaken it, keeping literal click-outside-to-sleep fidelity.
 */
export function InactiveAwakeToolbar({
  editor,
}: {
  editor: Editor | null;
}) {
  if (!editor) return null;

  return (
    <div
      role="toolbar"
      aria-label="Inactive source pane formatting"
      onMouseDown={(e) => e.preventDefault()}
      className="source-format-rail flex shrink-0 flex-wrap items-center gap-0.5 bg-[var(--pane-header-awake)]"
    >
      <span
        className="mr-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--wake-ink)]"
        style={{ fontFamily: "var(--font-mono-ui)" }}
      >
        Source
      </span>
      <ToolBtn
        title="Undo"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Redo"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 className="h-3.5 w-3.5" />
      </ToolBtn>
      <Sep />
      <ToolBtn
        title="Heading 1"
        active={editor.isActive("heading", { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
      >
        <span className="text-[11px] font-bold">H1</span>
      </ToolBtn>
      <ToolBtn
        title="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <span className="text-[11px] font-bold">H2</span>
      </ToolBtn>
      <Sep />
      <ToolBtn
        title="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Underline"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className="h-3.5 w-3.5" />
      </ToolBtn>
      <Sep />
      <ToolBtn
        title="Bulleted list"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Numbered list"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Checklist"
        active={editor.isActive("taskList")}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
      >
        <ListChecks className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Blockquote"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Insert horizontal line"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      >
        <Minus className="h-3.5 w-3.5" />
      </ToolBtn>
      <Sep />
      <ToolBtn
        title="Align left"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </ToolBtn>
      <ToolBtn
        title="Align center"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </ToolBtn>
      <Sep />
      <ToolBtn
        title="Clear formatting"
        onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
      >
        <RemoveFormatting className="h-3.5 w-3.5" />
      </ToolBtn>
    </div>
  );
}
