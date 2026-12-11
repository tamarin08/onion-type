import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getOrInitSettings, serializeSettings } from "@/lib/db-helpers";
import { FONT_NAMES } from "@/lib/constants";

export const dynamic = "force-dynamic";

const updateSettingsSchema = z.object({
  theme: z.enum(["literary", "terminal", "frutiger", "metro"]).optional(),
  aspectRatio: z
    .enum(["fit", "16:10", "16:9", "4:3", "3:2", "5:4", "21:9"])
    .optional(),
  defaultInactiveFont: z
    .string()
    .refine((v) => FONT_NAMES.includes(v), "Unsupported font")
    .optional(),
  defaultActiveFont: z
    .string()
    .refine((v) => FONT_NAMES.includes(v), "Unsupported font")
    .optional(),
  defaultFontSize: z.number().int().min(13).max(30).optional(),
  defaultLineHeight: z.number().min(1.25).max(2.5).optional(),
  defaultOnionSoftness: z.number().int().min(0).max(100).optional(),
  defaultOnionTint: z
    .enum(["theme", "sepia", "slate", "cobalt", "phosphor", "terracotta"])
    .optional(),
  defaultOnionAlignment: z
    .enum(["perfect", "small-over", "small-under", "full-over", "full-under"])
    .optional(),
  defaultScrollSync: z.boolean().optional(),
  paperGrain: z.boolean().optional(),
  crtScanlines: z.boolean().optional(),
  showWordCount: z.boolean().optional(),
  showSleepHint: z.boolean().optional(),
  autosaveDelayMs: z.number().int().min(250).max(4000).optional(),
});

export async function GET() {
  try {
    const row = await getOrInitSettings();
    return Response.json({ settings: serializeSettings(row) });
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return Response.json(
      { error: "Failed to load application settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    await getOrInitSettings();
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid settings payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(appSettings)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(appSettings.id, 1))
      .returning();

    return Response.json({ settings: serializeSettings(updated) });
  } catch (err) {
    console.error("PATCH /api/settings error:", err);
    return Response.json(
      { error: "Failed to update settings." },
      { status: 500 }
    );
  }
}
