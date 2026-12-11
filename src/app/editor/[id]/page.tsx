import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { documents, documentSnapshots } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import {
  isValidUuid,
  serializeDocument,
  serializeSnapshot,
} from "@/lib/db-helpers";
import { DualPaneEditor } from "@/components/DualPaneEditor";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!doc) {
    notFound();
  }

  const snapshots = await db
    .select()
    .from(documentSnapshots)
    .where(eq(documentSnapshots.documentId, id))
    .orderBy(desc(documentSnapshots.createdAt))
    .limit(40);

  return (
    <DualPaneEditor
      initialDocument={serializeDocument(doc)}
      initialSnapshots={snapshots.map(serializeSnapshot)}
    />
  );
}
