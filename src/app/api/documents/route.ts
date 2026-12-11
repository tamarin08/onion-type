import { db } from "@/db";
import { documents } from "@/db/schema";
import { asc, desc, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { ensureSeeded, serializeDocument } from "@/lib/db-helpers";
import { FONT_NAMES, normalizeOnionAlignment } from "@/lib/constants";
import { countWords, sanitizeEditorHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const createDocSchema = z.object({
  title: z.string().trim().max(180).optional(),
  subtitle: z.string().trim().max(260).optional(),
  inactiveContent: z.string().max(500_000).optional(),
  activeContent: z.string().max(500_000).optional(),
  inactiveFont: z
    .string()
    .refine((v) => FONT_NAMES.includes(v), "Unsupported font")
    .optional(),
  activeFont: z
    .string()
    .refine((v) => FONT_NAMES.includes(v), "Unsupported font")
    .optional(),
  fontSize: z.number().int().min(13).max(30).optional(),
  lineHeight: z.number().min(1.25).max(2.5).optional(),
  onionSoftness: z.number().int().min(0).max(100).optional(),
  onionTint: z
    .enum(["theme", "sepia", "slate", "cobalt", "phosphor", "terracotta"])
    .optional(),
  onionAlignment: z
    .enum(["perfect", "small-over", "small-under", "full-over", "full-under"])
    .optional(),
});

export async function GET(request: Request) {
  try {
    await ensureSeeded();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const sort = searchParams.get("sort") ?? "updated";

    const orderByClauses = [desc(documents.isPinned)];
    switch (sort) {
      case "title":
        orderByClauses.push(asc(documents.title));
        break;
      case "words":
        orderByClauses.push(desc(documents.wordCountActive), desc(documents.updatedAt));
        break;
      case "created":
        orderByClauses.push(desc(documents.createdAt));
        break;
      case "updated":
      default:
        orderByClauses.push(desc(documents.updatedAt));
        break;
    }

    const rows = q
      ? await db
          .select()
          .from(documents)
          .where(
            or(
              ilike(documents.title, `%${q}%`),
              ilike(documents.subtitle, `%${q}%`),
              ilike(documents.activeContent, `%${q}%`),
              ilike(documents.inactiveContent, `%${q}%`)
            )
          )
          .orderBy(...orderByClauses)
      : await db
          .select()
          .from(documents)
          .orderBy(...orderByClauses);

    return Response.json({
      documents: rows.map(serializeDocument),
    });
  } catch (err) {
    console.error("GET /api/documents error:", err);
    return Response.json(
      { error: "Failed to load manuscripts." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const settings = await ensureSeeded();
    let rawBody: unknown = {};
    try {
      rawBody = await request.json();
    } catch {
      rawBody = {};
    }

    const parsed = createDocSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid document payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const inactiveHtml = sanitizeEditorHtml(data.inactiveContent ?? "");
    const activeHtml = sanitizeEditorHtml(data.activeContent ?? "");

    const title = data.title && data.title.length > 0 ? data.title : "Untitled";
    const subtitle = data.subtitle ?? "";

    const now = new Date();
    const [created] = await db
      .insert(documents)
      .values({
        title,
        subtitle,
        inactiveContent: inactiveHtml,
        activeContent: activeHtml,
        inactiveFont: data.inactiveFont ?? settings.defaultInactiveFont,
        activeFont: data.activeFont ?? settings.defaultActiveFont,
        fontSize: data.fontSize ?? settings.defaultFontSize,
        lineHeight: data.lineHeight ?? settings.defaultLineHeight,
        onionSoftness: data.onionSoftness ?? settings.defaultOnionSoftness,
        onionTint: data.onionTint ?? settings.defaultOnionTint,
        onionVisible: true,
        onionAlignment:
          data.onionAlignment ??
          normalizeOnionAlignment(settings.defaultOnionAlignment),
        scrollSync: settings.defaultScrollSync,
        splitRatio: 50,
        passNumber: 1,
        wordCountInactive: countWords(inactiveHtml),
        wordCountActive: countWords(activeHtml),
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
    console.error("POST /api/documents error:", err);
    return Response.json(
      { error: "Failed to create manuscript." },
      { status: 500 }
    );
  }
}
