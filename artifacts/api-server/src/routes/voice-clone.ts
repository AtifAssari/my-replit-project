import { Router, type IRouter } from "express";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

ffmpeg.setFfmpegPath(
  process.env["FFMPEG_PATH"] ??
  "/nix/store/x5hwjkyng8385q1pqhz8wyqkq0izmhpi-replit-runtime-path/bin/ffmpeg"
);

const router: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.use(requireAuth);

const EL_BASE = "https://api.elevenlabs.io";

function getApiKey(): string {
  const key = process.env["ELEVENLABS_API_KEY"];
  if (!key) throw new Error("ELEVENLABS_API_KEY not configured");
  return key;
}

function compressToMp3(inputPath: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .audioChannels(1)
      .audioFrequency(16000)
      .audioBitrate("32k")
      .toFormat("mp3")
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .save(outputPath);
  });
}

router.post("/create", upload.array("samples", 10), async (req, res) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pronounce-clone-"));
  const tmpPaths: string[] = [];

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

    const apiKey = getApiKey();

    // Delete previous clone if exists
    if (user.elevenLabsVoiceId) {
      try {
        await fetch(`${EL_BASE}/v1/voices/${user.elevenLabsVoiceId}`, {
          method: "DELETE",
          headers: { "xi-api-key": apiKey },
        });
      } catch {
        // ignore
      }
    }

    // Compress each sample and build FormData for ElevenLabs
    const formData = new FormData();
    formData.append("name", `ProNounce_${user.displayName.replace(/\s+/g, "_")}_${Date.now()}`);
    formData.append("description", `Voice clone for ProNounce user ${user.displayName}`);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = (file.originalname?.split(".").pop()) || "webm";
      const rawPath = path.join(tmpDir, `raw_${i}.${ext}`);
      const mp3Path = path.join(tmpDir, `sample_${i}.mp3`);
      tmpPaths.push(rawPath, mp3Path);

      fs.writeFileSync(rawPath, file.buffer);
      await compressToMp3(rawPath, mp3Path);

      const mp3Buffer = fs.readFileSync(mp3Path);
      const blob = new Blob([mp3Buffer], { type: "audio/mpeg" });
      formData.append("files", blob, `sample_${i}.mp3`);

      req.log.info(
        { raw: file.buffer.length, compressed: mp3Buffer.length },
        `Sample ${i + 1} compressed`
      );
    }

    const response = await fetch(`${EL_BASE}/v1/voices/add`, {
      method: "POST",
      headers: { "xi-api-key": apiKey },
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
  } finally {
    for (const p of tmpPaths) {
      try { fs.unlinkSync(p); } catch {}
    }
    try { fs.rmdirSync(tmpDir); } catch {}
  }
});

router.delete("/", async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user?.elevenLabsVoiceId) {
      res.status(404).json({ error: "No voice clone found" });
      return;
    }

    try {
      await fetch(`${EL_BASE}/v1/voices/${user.elevenLabsVoiceId}`, {
        method: "DELETE",
        headers: { "xi-api-key": getApiKey() },
      });
    } catch {}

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
