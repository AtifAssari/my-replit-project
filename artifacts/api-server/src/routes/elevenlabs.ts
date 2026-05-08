import { Router, type IRouter } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import multer from "multer";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// ElevenLabs Speech-to-Speech with streaming response
// Uses Replit Connectors for authenticated proxy
router.post("/speech-to-speech", upload.single("audio"), async (req, res) => {
  try {
    const connectors = new ReplitConnectors();
    const voiceId = (req.body.voice_id as string) || "21m00Tcm4TlvDq8ikWAM";
    const audioBuffer = req.file?.buffer;

    if (!audioBuffer) {
      res.status(400).json({ error: "No audio file provided" });
      return;
    }

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], { type: req.file?.mimetype || "audio/wav" });
    formData.append("audio", blob, req.file?.originalname || "recording.wav");
    formData.append("model_id", "eleven_english_sts_v2");
    formData.append(
      "voice_settings",
      JSON.stringify({
        stability: 0.5,
        similarity_boost: 0.85,
        style: 0.2,
        use_speaker_boost: true,
      })
    );

    // Use streaming endpoint for lower latency
    const response = await connectors.proxy(
      "elevenlabs",
      `/v1/speech-to-speech/${voiceId}/stream`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      req.log.error({ status: response.status, body: errText }, "ElevenLabs S2S error");
      res.status(502).json({ error: "ElevenLabs processing failed", details: errText });
      return;
    }

    // Stream the audio response back to client
    res.set("Content-Type", "audio/mpeg");
    res.set("Transfer-Encoding", "chunked");
    res.set("X-Content-Type-Options", "nosniff");

    const audioData = await response.arrayBuffer();
    res.send(Buffer.from(audioData));
  } catch (err) {
    req.log.error({ err }, "Speech-to-speech route error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Upload a processed audio chunk to object storage and return a key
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

    // Store in-memory as base64 for retrieval during merge
    // In production you'd store to GCS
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

// Get available voices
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
