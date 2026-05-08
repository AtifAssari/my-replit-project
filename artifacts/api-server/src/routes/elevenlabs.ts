import { Router, type IRouter } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import multer from "multer";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Rachel — fallback

// ElevenLabs Speech-to-Speech — uses the user's personal voice clone if available
router.post("/speech-to-speech", requireAuth, upload.single("audio"), async (req, res) => {
  try {
    const connectors = new ReplitConnectors();
    const audioBuffer = req.file?.buffer;

    if (!audioBuffer) {
      res.status(400).json({ error: "No audio file provided" });
      return;
    }

    // Resolve voice ID: prefer user's personal clone
    let voiceId = DEFAULT_VOICE_ID;
    try {
      const [user] = await db
        .select({ elevenLabsVoiceId: usersTable.elevenLabsVoiceId })
        .from(usersTable)
        .where(eq(usersTable.id, req.user!.userId))
        .limit(1);
      if (user?.elevenLabsVoiceId) voiceId = user.elevenLabsVoiceId;
    } catch {
      // fallback to default
    }

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], { type: req.file?.mimetype || "audio/wav" });
    formData.append("audio", blob, req.file?.originalname || "recording.wav");
    formData.append("model_id", "eleven_english_sts_v2");
    // High similarity_boost keeps voice close to the cloned voice
    // Low stability allows natural variation (more expressive)
    // style=0 reduces stylization to focus on natural accent correction
    formData.append(
      "voice_settings",
      JSON.stringify({
        stability: 0.35,
        similarity_boost: 0.95,
        style: 0.0,
        use_speaker_boost: true,
      })
    );

    const response = await connectors.proxy(
      "elevenlabs",
      `/v1/speech-to-speech/${voiceId}/stream`,
      { method: "POST", body: formData }
    );

    if (!response.ok) {
      const errText = await response.text();
      req.log.error({ status: response.status, body: errText }, "ElevenLabs S2S error");
      res.status(502).json({ error: "ElevenLabs processing failed", details: errText });
      return;
    }

    res.set("Content-Type", "audio/mpeg");
    res.set("Transfer-Encoding", "chunked");
    res.set("X-Content-Type-Options", "nosniff");
    res.set("X-Voice-Id", voiceId);

    const audioData = await response.arrayBuffer();
    res.send(Buffer.from(audioData));
  } catch (err) {
    req.log.error({ err }, "Speech-to-speech route error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Store a processed audio chunk (in-memory base64)
router.post("/store-chunk", upload.single("audio"), async (req, res) => {
  try {
    const { libraryItemId, chunkIndex } = req.body as {
      libraryItemId: string;
      chunkIndex: string;
    };
    const audioBuffer = req.file?.buffer;

    if (!audioBuffer || !libraryItemId) {
      res.status(400).json({ error: "Audio and libraryItemId required" });
      return;
    }

    const b64 = audioBuffer.toString("base64");
    res.json({
      storageKey: `chunk_${libraryItemId}_${chunkIndex}`,
      b64Audio: b64,
      size: audioBuffer.length,
    });
  } catch (err) {
    req.log.error({ err }, "Store chunk error");
    res.status(500).json({ error: "Failed to store chunk" });
  }
});

// List available ElevenLabs voices
router.get("/voices", async (req, res) => {
  try {
    const connectors = new ReplitConnectors();
    const response = await connectors.proxy("elevenlabs", "/v1/voices", { method: "GET" });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Get voices error");
    res.status(500).json({ error: "Failed to fetch voices" });
  }
});

export default router;
