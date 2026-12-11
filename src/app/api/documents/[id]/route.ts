import { db } from "@/db";
import { documents, documentSnapshots } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  isValidUuid,
  serializeDocument,
  serializeSnapshot,
} from "@/lib/db-helpers";
import { FONT_NAMES } from "@/lib/constants";
import { countWords, sanitizeEditorHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const updateDocSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  subtitle: z.string().trim().max(260).optional(),
  inactiveContent: z.string().max(800_000).optional(),
  activeContent: z.string().max(800_000).optional(),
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
  onionVisible: z.boolean().optional(),
  onionAlignment: z
    .enum(["perfect", "small-over", "small-under", "full-over", "full-under"])
    .optional(),
  scrollSync: z.boolean().optional(),
  splitRatio: z.number().int().min(24).max(70).optional(),
  isPinned: z.boolean().optional(),
});

export async function GET(
  _request: Request,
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

    const snapshots = await db
      .select()
      .from(documentSnapshots)
      .where(eq(documentSnapshots.documentId, id))
      .orderBy(desc(documentSnapshots.createdAt))
      .limit(40);

    return Response.json({
      document: serializeDocument(doc),
      snapshots: snapshots.map(serializeSnapshot),
    });
  } catch (err) {
    console.error("GET /api/documents/[id] error:", err);
    return Response.json(
      { error: "Failed to load manuscript." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return Response.json({ error: "Invalid manuscript ID." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateDocSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid update payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const patch: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (data.title !== undefined) patch.title = data.title;
    if (data.subtitle !== undefined) patch.subtitle = data.subtitle;
    if (data.inactiveFont !== undefined) patch.inactiveFont = data.inactiveFont;
    if (data.activeFont !== undefined) patch.activeFont = data.activeFont;
    if (data.fontSize !== undefined) patch.fontSize = data.fontSize;
    if (data.lineHeight !== undefined) patch.lineHeight = data.lineHeight;
    if (data.onionSoftness !== undefined) patch.onionSoftness = data.onionSoftness;
    if (data.onionTint !== undefined) patch.onionTint = data.onionTint;
    if (data.onionVisible !== undefined) patch.onionVisible = data.onionVisible;
    if (data.onionAlignment !== undefined)
      patch.onionAlignment = data.onionAlignment;
    if (data.scrollSync !== undefined) patch.scrollSync = data.scrollSync;
    if (data.splitRatio !== undefined) patch.splitRatio = data.splitRatio;
    if (data.isPinned !== undefined) patch.isPinned = data.isPinned;

    if (data.inactiveContent !== undefined) {
      const safeInactive = sanitizeEditorHtml(data.inactiveContent);
      patch.inactiveContent = safeInactive;
      patch.wordCountInactive = countWords(safeInactive);
    }

    if (data.activeContent !== undefined) {
      const safeActive = sanitizeEditorHtml(data.activeContent);
      patch.activeContent = safeActive;
      patch.wordCountActive = countWords(safeActive);
    }

    const [updated] = await db
      .update(documents)
      .set(patch)
      .where(eq(documents.id, id))
      .returning();

    if (!updated) {
      return Response.json({ error: "Manuscript not found." }, { status: 404 });
    }

    return Response.json({ document: serializeDocument(updated) });
  } catch (err) {
    console.error("PATCH /api/documents/[id] error:", err);
    return Response.json(
      { error: "Failed to save manuscript." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return Response.json({ error: "Invalid manuscript ID." }, { status: 400 });
    }

    const [deleted] = await db
      .delete(documents)
      .where(eq(documents.id, id))
      .returning({ id: documents.id });

    if (!deleted) {
      return Response.json({ error: "Manuscript not found." }, { status: 404 });
    }

    return Response.json({ ok: true, id: deleted.id });
  } catch (err) {
    console.error("DELETE /api/documents/[id] error:", err);
    return Response.json(
      { error: "Failed to delete manuscript." },
      { status: 500 }
    );
  }
}
