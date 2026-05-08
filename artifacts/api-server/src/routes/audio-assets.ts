import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { audioAssetsTable, libraryItemsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/:sourceId", async (req, res) => {
  try {
    const { sourceId } = req.params;

    const [libItem] = await db
      .select({ id: libraryItemsTable.id })
      .from(libraryItemsTable)
      .where(
        and(
          eq(libraryItemsTable.id, sourceId),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      )
      .limit(1);

    if (!libItem) {
      res.status(404).json({ error: "Library item not found" });
      return;
    }

    const assets = await db
      .select()
      .from(audioAssetsTable)
      .where(eq(audioAssetsTable.sourceId, sourceId))
      .orderBy(desc(audioAssetsTable.createdAt));

    res.json(assets);
  } catch (err) {
    req.log.error({ err }, "Audio assets list error");
    res.status(500).json({ error: "Failed to fetch audio assets" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { sourceId, originalAudioUrl, proAudioUrl, durationMs, performanceScore } = req.body as {
      sourceId: string;
      originalAudioUrl: string;
      proAudioUrl: string;
      durationMs?: number;
      performanceScore?: number;
    };

    if (!sourceId || !originalAudioUrl || !proAudioUrl) {
      res.status(400).json({ error: "sourceId, originalAudioUrl, and proAudioUrl are required" });
      return;
    }

    const [libItem] = await db
      .select({ id: libraryItemsTable.id })
      .from(libraryItemsTable)
      .where(
        and(
          eq(libraryItemsTable.id, sourceId),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      )
      .limit(1);

    if (!libItem) {
      res.status(404).json({ error: "Library item not found" });
      return;
    }

    const [asset] = await db
      .insert(audioAssetsTable)
      .values({ sourceId, originalAudioUrl, proAudioUrl, durationMs, performanceScore })
      .returning();

    res.status(201).json(asset);
  } catch (err) {
    req.log.error({ err }, "Audio asset create error");
    res.status(500).json({ error: "Failed to save audio asset" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [asset] = await db
      .select({ sourceId: audioAssetsTable.sourceId })
      .from(audioAssetsTable)
      .where(eq(audioAssetsTable.id, id))
      .limit(1);

    if (!asset) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }

    const [libItem] = await db
      .select({ id: libraryItemsTable.id })
      .from(libraryItemsTable)
      .where(
        and(
          eq(libraryItemsTable.id, asset.sourceId),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      )
      .limit(1);

    if (!libItem) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await db.delete(audioAssetsTable).where(eq(audioAssetsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Audio asset delete error");
    res.status(500).json({ error: "Failed to delete audio asset" });
  }
});

export default router;
