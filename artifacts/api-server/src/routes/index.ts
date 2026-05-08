import { Router, type IRouter } from "express";
import healthRouter from "./health";
import elevenLabsRouter from "./elevenlabs";
import ocrRouter from "./ocr";
import authRouter from "./auth";
import libraryRouter from "./library";
import pdfRouter from "./pdf";
import mergeRouter from "./merge";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/library", libraryRouter);
router.use("/elevenlabs", elevenLabsRouter);
router.use("/ocr", ocrRouter);
router.use("/pdf", pdfRouter);
router.use("/merge", mergeRouter);

export default router;
