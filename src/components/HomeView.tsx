"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check, Copy, Download, FileText, LayoutGrid, List, Loader2, Monitor, MoreHorizontal, Palette, Pencil, Pin, PinOff, Plus, Search, Settings, Trash2, Upload, X } from "lucide-react";
import type { SerializedDocument } from "@/lib/db-helpers";
import { ASPECT_RATIO_PRESETS, ONION_TINT_PRESETS, THEME_OPTIONS, computeOnionAlignmentOffsetPx, computeOnionOptics, getFontCssFamily } from "@/lib/constants";
import { extractPlainText } from "@/lib/sanitize";
import { FullscreenControl } from "./FullscreenControl";
import { MindfulMessage } from "./MindfulMessage";
import { DesktopFrame } from "./DesktopFrame";
import { OnionLogo } from "./OnionLogo";
import { AspectRatioDropdown } from "./AppChromeMenus";
import { SettingsDrawer } from "./SettingsDrawer";
import { useSettings } from "./SettingsContext";
import { AestheticPicker } from "./AestheticPicker";
import { ThemeArt } from "./ThemeArt";
import { DeleteConfirmModal, ImportFileModal, NewDocumentModal } from "./HomeModals";

function formatRelativeTime(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function HomeView({ initialDocuments }: { initialDocuments: SerializedDocument[] }) {
  const router = useRouter();
  const { settings, updateSettings, setSettingsOpen, savingSettings } = useSettings();
  const [docs, setDocs] = useState(initialDocuments);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"updated" | "title" | "words" | "created">("updated");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SerializedDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [installerAvailable, setInstallerAvailable] = useState(false);
  const dragDepthRef = useRef(0);
  const renameCancelled = useRef(false);

  useEffect(() => {
    if (navigator.userAgent.includes("OnionTypeDesktop/")) return;
    const controller = new AbortController();
    fetch("/downloads/Onion-Type-Setup.exe", { method: "HEAD", signal: controller.signal })
      .then((response) => setInstallerAvailable(response.ok))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!menuOpenId) return;
    const close = () => setMenuOpenId(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", close); window.removeEventListener("keydown", onKey); };
  }, [menuOpenId]);

  const filteredDocs = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = docs.filter((doc) => !term || `${doc.title} ${doc.subtitle} ${extractPlainText(doc.activeContent)} ${extractPlainText(doc.inactiveContent)}`.toLowerCase().includes(term));
    return list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "words") return b.wordCountActive - a.wordCountActive;
      return new Date(sortBy === "created" ? b.createdAt : b.updatedAt).getTime() - new Date(sortBy === "created" ? a.createdAt : a.updatedAt).getTime();
    });
  }, [docs, query, sortBy]);

  const mostRecent = useMemo(() => [...docs].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0], [docs]);
  const totalWords = docs.reduce((sum, d) => sum + d.wordCountActive, 0);
  const currentRatio = ASPECT_RATIO_PRESETS.find((p) => p.id === settings.aspectRatio) ?? ASPECT_RATIO_PRESETS[0];
  const activeTheme = THEME_OPTIONS.find((theme) => theme.id === settings.theme) ?? THEME_OPTIONS[0];
  const mood = {
    literary: { room: "THE WRITING ROOM", description: "A quiet place for your next draft.", note: "Warm paper. Thoughtful margins. Room to think.", footer: "Every draft leaves a little of itself behind.", code: "PAPER / INK" },
    terminal: { room: "WORKSTATION / 01", description: "A clear signal. A fresh buffer. Your next iteration.", note: "Low light. Clear focus. Nothing between you and the words.", footer: "write → revise → repeat", code: "MONO / CRT" },
    frutiger: { room: "YOUR CREATIVE SPACE", description: "Make space. Find your flow.", note: "Open skies. Clear glass. A brighter perspective.", footer: "A little clarity for your next idea.", code: "LIGHT / GLASS" },
    metro: { room: "MAKE SOMETHING NEW", description: "Big ideas start with a little colour.", note: "Bright ideas. Bold shapes. Make it yours.", footer: "Make a little noise with your words.", code: "VECTOR / COLOUR" },
  }[settings.theme];

  const openDoc = (id: string) => router.push(`/editor/${id}`);

  async function updateDocument(id: string, payload: Record<string, unknown>) {
    const response = await fetch(`/api/documents/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save changes.");
    setDocs((prev) => prev.map((item) => item.id === id ? data.document : item));
  }

  const togglePin = async (doc: SerializedDocument) => {
    setMenuOpenId(null);
    setMutatingId(doc.id);
    try { await updateDocument(doc.id, { isPinned: !doc.isPinned }); }
    catch (err) { setToast(err instanceof Error ? err.message : "Unable to update pin."); }
    finally { setMutatingId(null); }
  };

  const startRename = (doc: SerializedDocument) => {
    setMenuOpenId(null); renameCancelled.current = false; setRenamingId(doc.id); setRenameDraft(doc.title);
  };

  const commitRename = async (doc: SerializedDocument) => {
    if (renameCancelled.current) { renameCancelled.current = false; return; }
    setRenamingId(null);
    if (!renameDraft.trim() || renameDraft.trim() === doc.title) return;
    try { await updateDocument(doc.id, { title: renameDraft.trim() }); }
    catch (err) { setToast(err instanceof Error ? err.message : "Unable to rename file."); }
  };

  const duplicate = async (doc: SerializedDocument) => {
    setMenuOpenId(null); setMutatingId(doc.id);
    try {
      const response = await fetch(`/api/documents/${doc.id}/duplicate`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to duplicate file.");
      setDocs((prev) => [data.document, ...prev]); setToast("A new copy is ready.");
    } catch (err) { setToast(err instanceof Error ? err.message : "Unable to duplicate file."); }
    finally { setMutatingId(null); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/documents/${deleteTarget.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to delete file. Please try again.");
      setDocs((prev) => prev.filter((item) => item.id !== deleteTarget.id)); setDeleteTarget(null);
    } catch (err) { setToast(err instanceof Error ? err.message : "Unable to delete file."); }
    finally { setDeleting(false); }
  };

  const exportDoc = (id: string, format: "md" | "txt" | "html" | "onion" | "docx") => {
    setMenuOpenId(null);
    const link = document.createElement("a");
    link.href = `/api/documents/${id}/export?format=${format}`;
    link.rel = "noopener";
    document.body.appendChild(link); link.click(); link.remove();
  };

  return (
    <DesktopFrame>
      <div className="home-page" onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault(); dragDepthRef.current += 1; setDragging(true);
      }} onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }} onDragLeave={() => {
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (!dragDepthRef.current) setDragging(false);
      }} onDrop={(event) => {
        event.preventDefault(); dragDepthRef.current = 0; setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) { setDroppedFile(file); setImportOpen(true); }
      }}>
        <header className="onion-titlebar home-chrome">
          <div className="chrome-brand"><OnionLogo size={27} /><span>Onion Type</span><small>{mood.room}</small></div>
          <div className="home-chrome-right">
            <span className="studio-status"><i className="status-light" />{savingSettings ? "Saving preferences" : "Workspace ready"}</span>
            <FullscreenControl />
            <AspectRatioDropdown />
            <button type="button" className="studio-text-button" onClick={() => setSettingsOpen(true)} aria-label="Open Studio Settings"><Settings /><span>Preferences</span></button>
          </div>
        </header>
        <div className="onion-titlebar-accent" />

        <main className="home-scroll onion-scroll">
          <div className="home-main">
            <section className="home-masthead" aria-label="Onion Type writing studio">
              <div className="masthead-copy">
                <div className="masthead-eyebrow">A recursive writing tool</div>
                <div className="masthead-wordmark"><OnionLogo size={72} /><h1>Onion <em>Type</em></h1></div>
                <p className="masthead-description">{mood.description}</p>
                <div className="masthead-actions">
                  <button type="button" className="studio-button studio-button-primary" onClick={() => setNewOpen(true)}><Plus /><span>New File</span></button>
                  <button type="button" className="studio-button" disabled={!mostRecent} onClick={() => mostRecent && openDoc(mostRecent.id)} title={mostRecent ? `Continue ${mostRecent.title}` : "No manuscripts yet"}><span>Continue</span><ArrowRight /></button>
                  <button type="button" className="studio-text-button" onClick={() => { setDroppedFile(null); setImportOpen(true); }}><Upload /><span>Import File</span></button>
                  {installerAvailable && <a className="studio-text-button" href="/downloads/Onion-Type-Setup.exe" download aria-label="Download Windows installer"><Download /><span>Windows app</span></a>}
                </div>
              </div>
              <div className="masthead-art"><ThemeArt theme={settings.theme} /></div>
            </section>

            <MindfulMessage />
            <div className="home-content-grid">
              <section className="library-column" aria-labelledby="library-heading">
                <div className="section-heading-row">
                  <div className="library-title"><h2 id="library-heading">Your manuscripts</h2><span className="library-count">{String(filteredDocs.length).padStart(2, "0")}</span></div>
                  <span className="studio-eyebrow">The collection</span>
                </div>
                <div className="library-controls">
                  <div className="library-search"><Search /><input className="studio-field" type="search" aria-label="Filter previous manuscripts" placeholder="Find a manuscript…" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button type="button" className="studio-icon-button" onClick={() => setQuery("")} aria-label="Clear search"><X /></button>}</div>
                  <select className="studio-field" aria-label="Sort manuscripts" value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}><option value="updated">Last edited</option><option value="title">Title A–Z</option><option value="words">Word count</option><option value="created">Newest created</option></select>
                  <div className="library-view-switch" role="group" aria-label="Library display"><button type="button" aria-label="Gallery card view" title="Gallery view" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")}><LayoutGrid /></button><button type="button" aria-label="Compact list view" title="List view" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}><List /></button></div>
                </div>

                {filteredDocs.length === 0 && query ? (
                  <div className="library-empty"><Search size={24} className="mx-auto" /><h3>No matching manuscripts</h3><p>Try another title or a word from your draft.</p><button type="button" className="studio-button" onClick={() => setQuery("")}>Clear search</button></div>
                ) : (
                  <div className="draft-collection" data-view={viewMode}>
                    {filteredDocs.map((doc, index) => {
                      const ghost = extractPlainText(doc.inactiveContent).slice(0, 300);
                      const foreground = extractPlainText(doc.activeContent).slice(0, 300);
                      const optics = computeOnionOptics(doc.onionSoftness);
                      const tint = ONION_TINT_PRESETS.find((item) => item.id === doc.onionTint)?.cssColor ?? "var(--onion-ghost-default)";
                      return (
                        <article className="draft-card" key={doc.id} aria-busy={mutatingId === doc.id}>
                          <div className="draft-card-top">
                            <span className="draft-folio">{doc.isPinned ? <Pin aria-label="Pinned" /> : <FileText />}<span>{String(index + 1).padStart(2, "0")}</span></span>
                            <div className="draft-top-right"><span className="draft-pass">PASS {String(doc.passNumber).padStart(2, "0")}</span><div className="draft-menu-anchor" onPointerDown={(event) => event.stopPropagation()}>
                              <button type="button" className="studio-icon-button" aria-label={`Actions for ${doc.title}`} aria-haspopup="menu" aria-expanded={menuOpenId === doc.id} disabled={mutatingId === doc.id} onClick={() => setMenuOpenId(menuOpenId === doc.id ? null : doc.id)}>{mutatingId === doc.id ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}</button>
                              {menuOpenId === doc.id && <DocActionMenu doc={doc} onOpen={() => openDoc(doc.id)} onRename={() => startRename(doc)} onPin={() => void togglePin(doc)} onDuplicate={() => void duplicate(doc)} onExport={(format) => exportDoc(doc.id, format)} onDelete={() => { setMenuOpenId(null); setDeleteTarget(doc); }} />}
                            </div></div>
                          </div>
                          {renamingId === doc.id ? <input autoFocus className="studio-field draft-rename" value={renameDraft} aria-label="Rename manuscript" maxLength={180} onChange={(event) => setRenameDraft(event.target.value)} onBlur={() => void commitRename(doc)} onKeyDown={(event) => {
                            if (event.key === "Enter") event.currentTarget.blur();
                            if (event.key === "Escape") { renameCancelled.current = true; setRenamingId(null); }
                          }} /> : <button className="draft-title" type="button" onClick={() => openDoc(doc.id)}><span>{doc.title}</span></button>}
                          {doc.subtitle && <p className="draft-subtitle">{doc.subtitle}</p>}
                          <button type="button" className="draft-preview" onClick={() => openDoc(doc.id)} aria-label={`Open ${doc.title}`}>
                            <div className="draft-preview-inner">
                              {ghost && <p aria-hidden="true" className="preview-onion" style={{ fontFamily: getFontCssFamily(doc.inactiveFont), color: tint, opacity: doc.onionVisible ? optics.opacity : 0, filter: optics.blurPx ? `blur(${optics.blurPx}px)` : "none", transform: `translateY(${computeOnionAlignmentOffsetPx(doc.onionAlignment, 13, 1.65)}px)` }}>{ghost}</p>}
                              <p className="preview-active" style={{ fontFamily: getFontCssFamily(doc.activeFont) }}>{foreground}</p>
                            </div>
                          </button>
                          <div className="draft-meta"><span className="draft-counts"><span>{doc.wordCountActive} words</span><i /><span>{doc.wordCountInactive} reference</span></span><span>{formatRelativeTime(doc.updatedAt)}</span></div>
                        </article>
                      );
                    })}
                    {!query && <button className="draft-new" type="button" onClick={() => setNewOpen(true)} aria-label="Create a new manuscript"><span className="draft-new-icon"><Plus /></span><span>A fresh sheet.</span></button>}
                  </div>
                )}
                <div className="library-footnote"><Check /><span>Saved to your workspace. Ready when you are.</span></div>
              </section>

              <aside className="studio-sidebar" aria-label="Workspace appearance">
                <section className="sidebar-section">
                  <div className="sidebar-heading"><h2 className="studio-eyebrow">Find your atmosphere</h2><Palette /></div>
                  <AestheticPicker value={settings.theme} onChange={(theme) => void updateSettings({ theme })} />
                  <p className="sidebar-caption">{mood.note}</p>
                </section>
                <section className="sidebar-section">
                  <div className="sidebar-heading"><h2 className="studio-eyebrow">Workspace</h2><Monitor /></div>
                  <div className="aspect-options" role="group" aria-label="Workspace aspect ratio">
                    {[ASPECT_RATIO_PRESETS[6], ...ASPECT_RATIO_PRESETS.slice(0, 6)].map((preset) => <button type="button" key={preset.id} aria-pressed={settings.aspectRatio === preset.id} title={`${preset.description} · ${preset.resolution}`} onClick={() => void updateSettings({ aspectRatio: preset.id })}>{preset.id === "fit" ? "Full" : preset.label}</button>)}
                  </div>
                  <p className="sidebar-caption">{currentRatio.description}</p>
                </section>
                <div className="sidebar-bottom"><button type="button" className="studio-text-button" onClick={() => setSettingsOpen(true)}>All preferences <ArrowUpRight /></button><span>{mood.code}</span></div>
                {installerAvailable && <a className="installer-link" href="/downloads/Onion-Type-Setup.exe" download><span className="installer-icon"><Download size={15} /></span><span><strong>Get Onion Type for Windows</strong><small>64-bit installer · works offline</small></span><ArrowUpRight size={14} /></a>}
              </aside>
            </div>
          </div>
        </main>
        <footer className="home-footer"><span className="footer-note">{mood.footer}</span><div className="footer-meta"><span>{docs.length} {docs.length === 1 ? "file" : "files"} · {totalWords.toLocaleString()} words</span><span><b>{activeTheme.name}</b></span></div></footer>

        {dragging && <div className="home-drop-overlay"><Upload size={30} /><span>Drop your manuscript here.</span></div>}
        {toast && <div className="studio-toast" role="status">{toast}</div>}
        <NewDocumentModal open={newOpen} onClose={() => setNewOpen(false)} onCreated={(doc) => { setNewOpen(false); openDoc(doc.id); }} />
        <ImportFileModal open={importOpen} initialFile={droppedFile} onClose={() => { setImportOpen(false); setDroppedFile(null); }} onImported={(doc) => { setImportOpen(false); setDroppedFile(null); openDoc(doc.id); }} />
        <DeleteConfirmModal doc={deleteTarget} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void confirmDelete()} />
        <SettingsDrawer />
      </div>
    </DesktopFrame>
  );
}

function DocActionMenu({ doc, onOpen, onRename, onPin, onDuplicate, onExport, onDelete }: {
  doc: SerializedDocument;
  onOpen: () => void;
  onRename: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  onExport: (format: "md" | "txt" | "html" | "onion" | "docx") => void;
  onDelete: () => void;
}) {
  return (
    <div className="draft-menu" role="menu" aria-label={`Actions for ${doc.title}`}>
      <button type="button" role="menuitem" onClick={onOpen}><ArrowUpRight />Open manuscript</button>
      <button type="button" role="menuitem" onClick={onRename}><Pencil />Rename</button>
      <button type="button" role="menuitem" onClick={onPin}>{doc.isPinned ? <PinOff /> : <Pin />}{doc.isPinned ? "Unpin" : "Pin to top"}</button>
      <button type="button" role="menuitem" onClick={onDuplicate}><Copy />Duplicate</button>
      <hr />
      <button type="button" role="menuitem" onClick={() => onExport("md")}><Download />Markdown</button>
      <button type="button" role="menuitem" onClick={() => onExport("txt")}><Download />Plain text</button>
      <button type="button" role="menuitem" onClick={() => onExport("docx")}><Download />Word document (.docx)</button>
      <button type="button" role="menuitem" onClick={() => onExport("html")}><Download />Formatted HTML</button>
      <button type="button" role="menuitem" onClick={() => onExport("onion")}><Download />Onion Type bundle</button>
      <hr />
      <button type="button" role="menuitem" className="danger-action" onClick={onDelete}><Trash2 />Delete</button>
    </div>
  );
}
