import { Router, type IRouter } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import multer from "multer";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// ElevenLabs Speech-to-Speech via Replit Connectors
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

    const response = await connectors.proxy(
      "elevenlabs",
      `/v1/speech-to-speech/${voiceId}`,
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

    const audioData = await response.arrayBuffer();
    res.set("Content-Type", "audio/mpeg");
    res.set("Content-Length", String(audioData.byteLength));
    res.send(Buffer.from(audioData));
  } catch (err) {
    req.log.error({ err }, "Speech-to-speech route error");
    res.status(500).json({ error: "Internal server error" });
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
