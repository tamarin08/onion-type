import { db } from "@/db";
import { documents, documentSnapshots } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { isValidUuid, serializeSnapshot } from "@/lib/db-helpers";
import { countWords, sanitizeEditorHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const createSnapshotSchema = z.object({
  label: z.string().trim().max(120).optional(),
  inactiveContent: z.string().max(800_000).optional(),
  activeContent: z.string().max(800_000).optional(),
});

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

    const parsed = createSnapshotSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json({ error: "Invalid snapshot payload." }, { status: 400 });
    }

    const inactiveHtml =
      parsed.data.inactiveContent !== undefined
        ? sanitizeEditorHtml(parsed.data.inactiveContent)
        : doc.inactiveContent;
    const activeHtml =
      parsed.data.activeContent !== undefined
        ? sanitizeEditorHtml(parsed.data.activeContent)
        : doc.activeContent;

    await db.insert(documentSnapshots).values({
      documentId: doc.id,
      passNumber: doc.passNumber,
      label:
        parsed.data.label && parsed.data.label.length > 0
          ? parsed.data.label
          : `Pass ${doc.passNumber} · Milestone`,
      inactiveContent: inactiveHtml,
      activeContent: activeHtml,
      wordCountInactive: countWords(inactiveHtml),
      wordCountActive: countWords(activeHtml),
    });

    const snapshots = await db
      .select()
      .from(documentSnapshots)
      .where(eq(documentSnapshots.documentId, doc.id))
      .orderBy(desc(documentSnapshots.createdAt))
      .limit(40);

    return Response.json(
      { snapshots: snapshots.map(serializeSnapshot) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/documents/[id]/snapshots error:", err);
    return Response.json(
      { error: "Failed to save snapshot." },
      { status: 500 }
    );
  }
}
