import { Router, type IRouter } from "express";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function getAI() {
  const baseURL = process.env["AI_INTEGRATIONS_GEMINI_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_GEMINI_API_KEY"];
  if (!baseURL || !apiKey) throw new Error("Gemini AI integration not configured");
  // Replit AI Integrations base URL already contains the full path — set apiVersion: "" to prevent the SDK from appending any version segment
  return new GoogleGenAI({ apiKey, httpOptions: { baseUrl: baseURL, apiVersion: "" } });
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
            { inlineData: { mimeType, data: b64 } },
            {
              text: [
                "Extract ALL visible text from this image for English pronunciation training.",
                "Rules:",
                "- Return only the raw text, exactly as it appears",
                "- No markdown, no bullet points, no explanations",
                "- Preserve natural sentence flow with spaces between sentences",
                "- Skip decorative elements, logos, or watermarks",
                "- If text is unclear or unreadable, do your best to infer from context",
                "- If there is truly NO readable text, respond with: [No readable text found]",
              ].join("\n"),
            },
          ],
        },
      ],
      config: { maxOutputTokens: 8192 },
    });

    const text = (response.text ?? "").trim();
    if (!text || text === "[No readable text found]") {
      res.json({ text: "", warning: "No readable text was found in this image. Try a clearer photo." });
      return;
    }
    res.json({ text });
  } catch (err) {
    req.log.error({ err }, "OCR extract error");
    res.status(500).json({ error: "Failed to extract text from image" });
  }
});

export default router;
