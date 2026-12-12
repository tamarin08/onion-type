import { exportWord } from "@/lib/word-files";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isValidUuid } from "@/lib/db-helpers";
import {
  extractPlainText,
  htmlToMarkdown,
  sanitizeEditorHtml,
} from "@/lib/sanitize";

export const dynamic = "force-dynamic";

function safeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return slug || "onion-type-manuscript";
}

function escapeTitle(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return Response.json({ error: "Invalid manuscript ID." }, { status: 400 });
    }

    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!doc) {
      return Response.json({ error: "Manuscript not found." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") ?? "md").toLowerCase();
    const layer = (searchParams.get("layer") ?? "active").toLowerCase();
    if (!["md", "markdown", "txt", "html", "onion", "json", "docx", "print"].includes(format) || !["active", "inactive", "both"].includes(layer)) return Response.json({ error: "Unsupported export format or layer." }, { status: 400 });
    const base = safeFilename(doc.title);

    const pickHtml = () => {
      if (layer === "inactive") return doc.inactiveContent;
      if (layer === "both") {
        return `<h2>Active Draft (Pass ${doc.passNumber})</h2>${doc.activeContent}<hr /><h2>Inactive Ghost Layer</h2>${doc.inactiveContent}`;
      }
      return doc.activeContent;
    };

    if (format === "onion" || format === "json") {
      const bundle = {
        format: "onion-type-project",
        version: 1,
        exportedAt: new Date().toISOString(),
        title: doc.title,
        subtitle: doc.subtitle,
        passNumber: doc.passNumber,
        inactiveFont: doc.inactiveFont,
        activeFont: doc.activeFont,
        fontSize: doc.fontSize,
        lineHeight: doc.lineHeight,
        onionSoftness: doc.onionSoftness,
        onionTint: doc.onionTint,
        onionAlignment: doc.onionAlignment,
        inactiveContent: doc.inactiveContent,
        activeContent: doc.activeContent,
      };
      return new Response(JSON.stringify(bundle, null, 2), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${base}.onion.json"`,
        },
      });
    }

    if (format === "docx") {
      const file = await exportWord(pickHtml(), doc.title, layer === "inactive" ? doc.inactiveFont : doc.activeFont, doc.fontSize);
      return new Response(new Uint8Array(file), { headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${base}.docx"`,
      } });
    }

    if (format === "txt") {
      const content = extractPlainText(pickHtml());
      return new Response(content, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${base}.txt"`,
        },
      });
    }

    if (format === "html" || format === "print") {
      const htmlDoc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeTitle(doc.title)} — Onion Type</title>
  <style>
    body { max-width: 68ch; margin: 4rem auto; padding: 0 1.5rem; font-family: Georgia, serif; font-size: ${doc.fontSize}px; line-height: ${doc.lineHeight}; color: #1f1e1c; background: #fffdf9; }
    blockquote { border-left: 2px solid #a64b2a; margin-left: 0; padding-left: 1rem; color: #57534a; font-style: italic; }
    hr { border: none; border-top: 1px solid #ded9ce; margin: 2rem 0; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #c8c3ba; padding: .4em .6em; vertical-align: top; overflow-wrap: anywhere; }
    th { background: #f1ede4; text-align: left; }
    a { color: #984631; text-decoration: underline; }
    @page { size: A4; margin: 20mm; }
    @media print { body { margin: 0; padding: 0; max-width: none; background: white; } h1,h2,h3 { break-after: avoid; } tr { break-inside: avoid; } }
    code { font-family: monospace; background: #f1ede4; padding: 0.1rem 0.35rem; border-radius: 3px; }
  </style>
</head>
<body>
  ${sanitizeEditorHtml(pickHtml())}
${format === "print" && searchParams.get("autoprint") === "1" ? "<script>window.addEventListener(\"load\",()=>window.print())</script>" : ""}
</body>
</html>`;
      return new Response(htmlDoc, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `${format === "print" ? "inline" : "attachment"}; filename="${base}.html"`,
        },
      });
    }

    const mdContent = htmlToMarkdown(pickHtml());
    return new Response(mdContent, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${base}.md"`,
      },
    });
  } catch (err) {
    console.error("GET /api/documents/[id]/export error:", err);
    return Response.json(
      { error: "Failed to export manuscript." },
      { status: 500 }
    );
  }
}
