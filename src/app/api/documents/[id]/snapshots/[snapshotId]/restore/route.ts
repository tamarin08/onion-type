import { db } from "@/db";
import { documents, documentSnapshots } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import {
  isValidUuid,
  serializeDocument,
  serializeSnapshot,
} from "@/lib/db-helpers";
import { countWords } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string; snapshotId: string }> }
) {
  try {
    const { id, snapshotId } = await context.params;
    if (!isValidUuid(id) || !isValidUuid(snapshotId)) {
      return Response.json({ error: "Invalid identifier." }, { status: 400 });
    }

    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!doc) {
      return Response.json({ error: "Manuscript not found." }, { status: 404 });
    }

    const [snap] = await db
      .select()
      .from(documentSnapshots)
      .where(
        and(
          eq(documentSnapshots.id, snapshotId),
          eq(documentSnapshots.documentId, id)
        )
      )
      .limit(1);

    if (!snap) {
      return Response.json({ error: "Snapshot not found." }, { status: 404 });
    }

    const now = new Date();
    await db.insert(documentSnapshots).values({
      documentId: doc.id,
      passNumber: doc.passNumber,
      label: `Auto-backup before restoring "${snap.label || `Pass ${snap.passNumber}`}"`,
      inactiveContent: doc.inactiveContent,
      activeContent: doc.activeContent,
      wordCountInactive: countWords(doc.inactiveContent),
      wordCountActive: countWords(doc.activeContent),
      createdAt: new Date(now.getTime() - 500),
    });

    const [updated] = await db
      .update(documents)
      .set({
        inactiveContent: snap.inactiveContent,
        activeContent: snap.activeContent,
        wordCountInactive: countWords(snap.inactiveContent),
        wordCountActive: countWords(snap.activeContent),
        passNumber: snap.passNumber,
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
    console.error("POST restore snapshot error:", err);
    return Response.json(
      { error: "Failed to restore snapshot." },
      { status: 500 }
    );
  }
}
