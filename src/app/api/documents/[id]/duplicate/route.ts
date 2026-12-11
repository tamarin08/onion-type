import { db } from "@/db";
import { documents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isValidUuid, serializeDocument } from "@/lib/db-helpers";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return Response.json({ error: "Invalid manuscript ID." }, { status: 400 });
    }

    const [source] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!source) {
      return Response.json({ error: "Manuscript not found." }, { status: 404 });
    }

    const now = new Date();
    const [copy] = await db
      .insert(documents)
      .values({
        title: `${source.title} (Copy)`,
        subtitle: source.subtitle,
        inactiveContent: source.inactiveContent,
        activeContent: source.activeContent,
        inactiveFont: source.inactiveFont,
        activeFont: source.activeFont,
        fontSize: source.fontSize,
        lineHeight: source.lineHeight,
        onionSoftness: source.onionSoftness,
        onionTint: source.onionTint,
        onionVisible: source.onionVisible,
        onionAlignment: source.onionAlignment,
        scrollSync: source.scrollSync,
        splitRatio: source.splitRatio,
        passNumber: source.passNumber,
        wordCountActive: source.wordCountActive,
        wordCountInactive: source.wordCountInactive,
        isPinned: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return Response.json({ document: serializeDocument(copy) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/documents/[id]/duplicate error:", err);
    return Response.json(
      { error: "Failed to duplicate manuscript." },
      { status: 500 }
    );
  }
}
