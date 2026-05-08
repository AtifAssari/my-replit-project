import { Router, type IRouter } from "express";
import multer from "multer";
import { execFile } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { db } from "@workspace/db";
import { libraryItemsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { Storage } from "@google-cloud/storage";

const execFileAsync = promisify(execFile);
const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const BUCKET = process.env["DEFAULT_OBJECT_STORAGE_BUCKET_ID"] ?? "";

function getStorage() {
  return new Storage();
}

/** Get page count and text via pdftotext (Poppler) */
async function extractPdfPage(
  pdfBuffer: Buffer,
  page?: number
): Promise<{ text: string; totalPages: number }> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pronounce-pdf-"));
  const pdfPath = path.join(tmpDir, "input.pdf");
  try {
    fs.writeFileSync(pdfPath, pdfBuffer);

    // Get page count: pdftotext with -q dumps all pages; count form-feeds
    const { stdout: fullText } = await execFileAsync("pdftotext", [
      "-q",
      "-enc", "UTF-8",
      pdfPath,
      "-",
    ]);
    const pages = fullText.split("\f").filter((p) => p.trim().length > 0);
    const totalPages = Math.max(1, pages.length);

    if (page !== undefined) {
      const pageText = pages[page - 1] ?? pages[0] ?? fullText.slice(0, 3000);
      return { text: pageText.trim(), totalPages };
    }

    return { text: pages[0]?.trim() ?? "", totalPages };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

router.use(requireAuth);

// Upload PDF → GCS + create library item
router.post("/upload", upload.single("pdf"), async (req, res) => {
  try {
    const buffer = req.file?.buffer;
    const originalName = req.file?.originalname ?? "upload.pdf";

    if (!buffer) {
      res.status(400).json({ error: "No PDF provided" });
      return;
    }

    // Count pages
    let totalPages = 1;
    try {
      const { totalPages: tp } = await extractPdfPage(buffer);
      totalPages = tp;
    } catch (e) {
      req.log.warn({ e }, "Could not count PDF pages, defaulting to 1");
    }

    // Upload to GCS
    const storageKey = `pdfs/${req.user!.userId}/${Date.now()}_${originalName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const storage = getStorage();
    await storage.bucket(BUCKET).file(storageKey).save(buffer, {
      contentType: "application/pdf",
      resumable: false,
    });

    // Create library item
    const title = (req.body.title as string) || originalName.replace(/\.pdf$/i, "");
    const [item] = await db
      .insert(libraryItemsTable)
      .values({
        userId: req.user!.userId,
        title,
        sourceType: "pdf",
        contentBody: "",
        progressPercentage: 0,
        chunkIndex: 0,
        totalChunks: 0,
        pdfStorageKey: storageKey,
        totalPages,
        lastPageRead: 1,
      })
      .returning();

    res.status(201).json({ ...item, totalPages });
  } catch (err) {
    req.log.error({ err }, "PDF upload error");
    res.status(500).json({ error: "Failed to upload PDF" });
  }
});

// Extract text from a specific page
router.get("/:id/page/:pageNum", async (req, res) => {
  try {
    const { id, pageNum } = req.params;
    const page = Math.max(1, parseInt(pageNum, 10) || 1);

    const [item] = await db
      .select()
      .from(libraryItemsTable)
      .where(
        and(
          eq(libraryItemsTable.id, id),
          eq(libraryItemsTable.userId, req.user!.userId)
        )
      )
      .limit(1);

    if (!item || !item.pdfStorageKey) {
      res.status(404).json({ error: "PDF not found" });
      return;
    }

    // Download from GCS
    const storage = getStorage();
    const [fileBuffer] = await storage.bucket(BUCKET).file(item.pdfStorageKey).download();

    const { text, totalPages } = await extractPdfPage(fileBuffer as Buffer, page);

    // Update last page read
    await db
      .update(libraryItemsTable)
      .set({ lastPageRead: page, lastAccessedAt: new Date() })
      .where(eq(libraryItemsTable.id, id));

    res.json({ page, totalPages, text });
  } catch (err) {
    req.log.error({ err }, "PDF page extract error");
    res.status(500).json({ error: "Failed to extract page text" });
  }
});

export default router;
