import { Router, type IRouter } from "express";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function getAI() {
  const baseURL = process.env["AI_INTEGRATIONS_GEMINI_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_GEMINI_API_KEY"];
  if (!baseURL || !apiKey) throw new Error("Gemini AI integration not configured");
  return new GoogleGenAI({ apiKey, httpOptions: { baseUrl: baseURL } });
}

router.post("/extract", upload.single("image"), async (req, res) => {
  try {
    const imageBuffer = req.file?.buffer;
    const mimeType = req.file?.mimetype;

    if (!imageBuffer || !mimeType) {
      res.status(400).json({ error: "No image provided" });
      return;
    }

    const ai = getAI();
    const b64 = imageBuffer.toString("base64");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: { mimeType, data: b64 },
            },
            {
              text: 'Extract the text from this image as a clean transcript for pronunciation training. Return only the raw text, no markdown formatting, no explanations. Preserve paragraph breaks with a single newline.',
            },
          ],
        },
      ],
      config: { maxOutputTokens: 8192 },
    });

    const text = response.text ?? "";
    res.json({ text: text.trim() });
  } catch (err) {
    req.log.error({ err }, "OCR extract error");
    res.status(500).json({ error: "Failed to extract text from image" });
  }
});

export default router;
