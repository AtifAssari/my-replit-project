import { Router, type IRouter } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import multer from "multer";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.use(requireAuth);

// Create or replace the user's personal voice clone
router.post("/create", upload.array("samples", 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ error: "At least one audio sample is required" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const connectors = new ReplitConnectors();

    // Delete previous clone if exists
    if (user.elevenLabsVoiceId) {
      try {
        await connectors.proxy("elevenlabs", `/v1/voices/${user.elevenLabsVoiceId}`, {
          method: "DELETE",
        });
      } catch {
        // ignore — may have been deleted already
      }
    }

    // Build multipart form for ElevenLabs Instant Voice Cloning
    const formData = new FormData();
    formData.append("name", `ProNounce_${user.displayName.replace(/\s+/g, "_")}_${Date.now()}`);
    formData.append(
      "description",
      `Personal voice clone for ProNounce user ${user.displayName}`
    );
    formData.append("labels", JSON.stringify({ app: "ProNounce", userId: user.id }));

    for (const file of files) {
      const blob = new Blob([new Uint8Array(file.buffer)], {
        type: file.mimetype || "audio/mpeg",
      });
      formData.append("files", blob, file.originalname || `sample_${Date.now()}.mp3`);
    }

    const response = await connectors.proxy("elevenlabs", "/v1/voices/add", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errText = await response.text();
      req.log.error({ status: response.status, body: errText }, "ElevenLabs voice clone error");
      res.status(502).json({ error: "Voice clone creation failed", details: errText });
      return;
    }

    const data = (await response.json()) as { voice_id: string };
    const voiceId = data.voice_id;

    await db
      .update(usersTable)
      .set({ elevenLabsVoiceId: voiceId, updatedAt: new Date() })
      .where(eq(usersTable.id, user.id));

    res.json({ voiceId, message: "Voice clone created successfully" });
  } catch (err) {
    req.log.error({ err }, "Voice clone create error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete the user's voice clone
router.delete("/", async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.elevenLabsVoiceId) {
      res.status(404).json({ error: "No voice clone found" });
      return;
    }

    const connectors = new ReplitConnectors();
    try {
      await connectors.proxy("elevenlabs", `/v1/voices/${user.elevenLabsVoiceId}`, {
        method: "DELETE",
      });
    } catch {
      // ignore ElevenLabs errors — clear from DB regardless
    }

    await db
      .update(usersTable)
      .set({ elevenLabsVoiceId: null, updatedAt: new Date() })
      .where(eq(usersTable.id, user.id));

    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Voice clone delete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get current clone status
router.get("/status", async (req, res) => {
  try {
    const [user] = await db
      .select({
        elevenLabsVoiceId: usersTable.elevenLabsVoiceId,
        nativeAccent: usersTable.nativeAccent,
        displayName: usersTable.displayName,
      })
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      hasClone: !!user.elevenLabsVoiceId,
      voiceId: user.elevenLabsVoiceId,
      nativeAccent: user.nativeAccent,
    });
  } catch (err) {
    req.log.error({ err }, "Voice clone status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
