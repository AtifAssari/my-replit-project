import { Router, type IRouter } from "express";
import healthRouter from "./health";
import elevenLabsRouter from "./elevenlabs";
import ocrRouter from "./ocr";
import authRouter from "./auth";
import libraryRouter from "./library";
import pdfRouter from "./pdf";
import mergeRouter from "./merge";
import audioAssetsRouter from "./audio-assets";
import voiceCloneRouter from "./voice-clone";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/library", libraryRouter);
router.use("/elevenlabs", elevenLabsRouter);
router.use("/ocr", ocrRouter);
router.use("/pdf", pdfRouter);
router.use("/merge", mergeRouter);
router.use("/audio-assets", audioAssetsRouter);
router.use("/voice-clone", voiceCloneRouter);

export default router;
