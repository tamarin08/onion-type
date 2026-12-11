import { db } from "@/db";
import { documents, documentSnapshots } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  isValidUuid,
  serializeDocument,
  serializeSnapshot,
} from "@/lib/db-helpers";
import { countWords, sanitizeEditorHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const advanceSchema = z.object({
  keepActiveCopy: z.boolean().optional().default(false),
  label: z.string().trim().max(120).optional(),
  inactiveContent: z.string().max(800_000).optional(),
  activeContent: z.string().max(800_000).optional(),
});

/**
 * Recursive writing pass rotation:
 * 1. Archives the current (inactive, active) pair into document_snapshots.
 * 2. Promotes the current Active draft down into the locked Inactive ghost layer.
 * 3. Opens a clean Active pane (or keeps a duplicate if keepActiveCopy is true).
 * 4. Increments passNumber.
 */
export async function POST(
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

    let rawBody: unknown = {};
    try {
      rawBody = await request.json();
    } catch {
      rawBody = {};
    }

    const parsed = advanceSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const currentInactive =
      parsed.data.inactiveContent !== undefined
        ? sanitizeEditorHtml(parsed.data.inactiveContent)
        : doc.inactiveContent;
    const currentActive =
      parsed.data.activeContent !== undefined
        ? sanitizeEditorHtml(parsed.data.activeContent)
        : doc.activeContent;

    const now = new Date();
    await db.insert(documentSnapshots).values({
      documentId: doc.id,
      passNumber: doc.passNumber,
      label:
        parsed.data.label && parsed.data.label.length > 0
          ? parsed.data.label
          : `Pass ${doc.passNumber} archived`,
      inactiveContent: currentInactive,
      activeContent: currentActive,
      wordCountInactive: countWords(currentInactive),
      wordCountActive: countWords(currentActive),
      createdAt: now,
    });

    const nextInactive = currentActive;
    const nextActive = parsed.data.keepActiveCopy ? currentActive : "";
    const nextPass = doc.passNumber + 1;

    const [updated] = await db
      .update(documents)
      .set({
        inactiveContent: nextInactive,
        activeContent: nextActive,
        wordCountInactive: countWords(nextInactive),
        wordCountActive: countWords(nextActive),
        passNumber: nextPass,
        onionVisible: true,
        updatedAt: now,
      })
      .where(eq(documents.id, doc.id))
      .returning();

    const snapshots = await db
      .select()
      .from(documentSnapshots)
      .where(eq(documentSnapshots.documentId, doc.id))
      .orderBy(desc(documentSnapshots.createdAt))
      .limit(40);

    return Response.json({
      document: serializeDocument(updated),
      snapshots: snapshots.map(serializeSnapshot),
    });
  } catch (err) {
    console.error("POST /api/documents/[id]/advance-pass error:", err);
    return Response.json(
      { error: "Failed to advance writing pass." },
      { status: 500 }
    );
  }
}
