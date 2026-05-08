import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { libraryItemsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const items = await db
      .select()
      .from(libraryItemsTable)
      .where(eq(libraryItemsTable.userId, req.user!.userId))
      .orderBy(desc(libraryItemsTable.lastAccessedAt));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Library list error");
    res.status(500).json({ error: "Failed to fetch library" });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      title,
      sourceType,
      contentBody,
      metadata,
      pdfStorageKey,
      totalPages,
      totalChunks,
    } = req.body as {
      title: string;
      sourceType: "scenario" | "ocr" | "manual" | "pdf";
      contentBody: string;
      metadata?: Record<string, unknown>;
      pdfStorageKey?: string;
      totalPages?: number;
      totalChunks?: number;
    };

    const [item] = await db
      .insert(libraryItemsTable)
      .values({
        userId: req.user!.userId,
        title,
        sourceType,
        contentBody,
        metadata: metadata ?? null,
        progressPercentage: 0,
        chunkIndex: 0,
        totalChunks: totalChunks ?? 0,
        completedBlocks: [],
        isCompleted: false,
        pdfStorageKey,
        totalPages,
      })
      .returning();

    res.status(201).json(item);
  } catch (err) {
    req.log.error({ err }, "Library create error");
    res.status(500).json({ error: "Failed to create library item" });
  }
});

router.put("/:id/progress", async (req, res) => {
  try {
    const { id } = req.params;
    const { progressPercentage, chunkIndex, lastPageRead, completedBlocks, isCompleted } = req.body as {
      progressPercentage: number;
      chunkIndex?: number;
      lastPageRead?: number;
      completedBlocks?: number[];
      isCompleted?: boolean;
    };

    const updateData: Partial<typeof libraryItemsTable.$inferInsert> = {
      progressPercentage,
      chunkIndex: chunkIndex ?? 0,
      lastAccessedAt: new Date(),
    };

    if (lastPageRead !== undefined) updateData.lastPageRead = lastPageRead;
    if (completedBlocks !== undefined) updateData.completedBlocks = completedBlocks;
    if (isCompleted !== undefined) updateData.isCompleted = isCompleted;

    const [item] = await db
      .update(libraryItemsTable)
      .set(updateData)
      .where(
        and(
          eq(libraryItemsTable.id, id),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      )
      .returning();

    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }
    res.json(item);
  } catch (err) {
    req.log.error({ err }, "Library progress update error");
    res.status(500).json({ error: "Failed to update progress" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db
      .delete(libraryItemsTable)
      .where(
        and(
          eq(libraryItemsTable.id, id),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      );
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Library delete error");
    res.status(500).json({ error: "Failed to delete item" });
  }
});

export default router;
