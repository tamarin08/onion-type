import { importWord } from "@/lib/word-files";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { ensureSeeded, serializeDocument } from "@/lib/db-helpers";
import { FONT_NAMES, normalizeOnionAlignment } from "@/lib/constants";
import {
  countWords,
  markdownToSafeHtml,
  plainTextToHtml,
  sanitizeEditorHtml,
} from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

function stripExtension(filename: string): string {
  return filename
    .replace(/\.onion\.json$/i, "")
    .replace(/\.(txt|md|markdown|html|htm|json|docx)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
}

export async function POST(request: Request) {
  try {
    const settings = await ensureSeeded();
    const contentType = request.headers.get("content-type") ?? "";

    let filename = "Imported Manuscript.txt";
    let rawText = "";
    let wordHtml: string | null = null;
    let targetPane: "inactive" | "active" | "both" = "inactive";
    let titleOverride = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const target = formData.get("targetPane");
      const customTitle = formData.get("title");

      if (target === "active" || target === "inactive" || target === "both") {
        targetPane = target;
      }
      if (typeof customTitle === "string" && customTitle.trim()) {
        titleOverride = customTitle.trim().slice(0, 180);
      }

      if (!(file instanceof File)) {
        return Response.json({ error: "No file provided." }, { status: 400 });
      }
      if (file.size > MAX_BYTES) {
        return Response.json(
          { error: "File exceeds the 10 MB manuscript size limit." },
          { status: 400 }
        );
      }

      filename = file.name || filename;
      if (filename.toLowerCase().endsWith(".docx")) {
        try { wordHtml = await importWord(Buffer.from(await file.arrayBuffer())); }
        catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not read this Word document." }, { status: 400 }); }
      } else rawText = await file.text();
    } else {
      const body = await request.json();
      if (typeof body?.filename === "string") filename = body.filename;
      if (typeof body?.content === "string") rawText = body.content;
      if (
        body?.targetPane === "active" ||
        body?.targetPane === "inactive" ||
        body?.targetPane === "both"
      ) {
        targetPane = body.targetPane;
      }
      if (typeof body?.title === "string") titleOverride = body.title.trim().slice(0, 180);
    }

    const lower = filename.toLowerCase();
    if (!/\.(txt|text|md|markdown|html|htm|json|docx)$/i.test(lower)) return Response.json({ error: "Choose a DOCX, text, Markdown, HTML, or Onion Type bundle file." }, { status: 400 });
    if (lower.endsWith(".docx") && wordHtml === null) return Response.json({ error: "Upload Word files using the file picker." }, { status: 400 });
    if (rawText.length > 2_000_000) return Response.json({ error: "This manuscript is too large to import." }, { status: 400 });
    let title = titleOverride || stripExtension(filename) || "Imported Manuscript";
    let subtitle = `Imported from ${filename}`;
    let inactiveContent = "";
    let activeContent = "";
    let inactiveFont = settings.defaultInactiveFont;
    let activeFont = settings.defaultActiveFont;
    let fontSize = settings.defaultFontSize;
    let lineHeight = settings.defaultLineHeight;
    let onionSoftness = settings.defaultOnionSoftness;
    let onionTint = settings.defaultOnionTint;
    let onionAlignment = normalizeOnionAlignment(settings.defaultOnionAlignment);
    let passNumber = 1;

    if (lower.endsWith(".onion.json") || lower.endsWith(".json")) {
      try {
        const parsed = JSON.parse(rawText);
        if (typeof parsed.title === "string" && parsed.title.trim() && !titleOverride) {
          title = parsed.title.trim().slice(0, 180);
        }
        if (typeof parsed.subtitle === "string") {
          subtitle = parsed.subtitle.slice(0, 260);
        }
        inactiveContent = sanitizeEditorHtml(String(parsed.inactiveContent ?? ""));
        activeContent = sanitizeEditorHtml(String(parsed.activeContent ?? ""));
        if (FONT_NAMES.includes(parsed.inactiveFont)) inactiveFont = parsed.inactiveFont;
        if (FONT_NAMES.includes(parsed.activeFont)) activeFont = parsed.activeFont;
        if (typeof parsed.fontSize === "number" && parsed.fontSize >= 13 && parsed.fontSize <= 30) {
          fontSize = Math.round(parsed.fontSize);
        }
        if (typeof parsed.lineHeight === "number" && parsed.lineHeight >= 1.25 && parsed.lineHeight <= 2.5) {
          lineHeight = parsed.lineHeight;
        }
        if (
          typeof parsed.onionSoftness === "number" &&
          parsed.onionSoftness >= 0 &&
          parsed.onionSoftness <= 100
        ) {
          onionSoftness = Math.round(parsed.onionSoftness);
        }
        if (
          ["theme", "sepia", "slate", "cobalt", "phosphor", "terracotta"].includes(
            parsed.onionTint
          )
        ) {
          onionTint = parsed.onionTint;
        }
        if (typeof parsed.onionAlignment === "string") {
          onionAlignment = normalizeOnionAlignment(parsed.onionAlignment);
        }
        if (typeof parsed.passNumber === "number" && parsed.passNumber >= 1) {
          passNumber = Math.min(999, Math.round(parsed.passNumber));
        }
      } catch {
        return Response.json(
          { error: "Invalid Onion Type (.onion.json) project file." },
          { status: 400 }
        );
      }
    } else {
      let convertedHtml = "";
      if (wordHtml !== null) convertedHtml = wordHtml;
      else if (lower.endsWith(".md") || lower.endsWith(".markdown")) {
        convertedHtml = markdownToSafeHtml(rawText);
      } else if (lower.endsWith(".html") || lower.endsWith(".htm")) {
        const bodyMatch = rawText.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        convertedHtml = sanitizeEditorHtml(bodyMatch ? bodyMatch[1] : rawText);
      } else {
        convertedHtml = plainTextToHtml(rawText);
      }

      if (targetPane === "active") {
        activeContent = convertedHtml;
      } else if (targetPane === "both") {
        inactiveContent = convertedHtml;
        activeContent = convertedHtml;
      } else {
        inactiveContent = convertedHtml;
      }
    }

    if (inactiveContent.length > 500_000 || activeContent.length > 500_000) return Response.json({ error: "The converted manuscript exceeds the text size limit." }, { status: 400 });
    const now = new Date();
    const [created] = await db
      .insert(documents)
      .values({
        title,
        subtitle,
        inactiveContent,
        activeContent,
        inactiveFont,
        activeFont,
        fontSize,
        lineHeight,
        onionSoftness,
        onionTint,
        onionVisible: true,
        onionAlignment,
        scrollSync: settings.defaultScrollSync,
        splitRatio: 50,
        passNumber,
        wordCountInactive: countWords(inactiveContent),
        wordCountActive: countWords(activeContent),
        isPinned: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return Response.json(
      { document: serializeDocument(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/documents/import error:", err);
    return Response.json(
      { error: "Failed to import file." },
      { status: 500 }
    );
  }
}
