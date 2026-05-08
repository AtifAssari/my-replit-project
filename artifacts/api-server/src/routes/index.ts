import { Router, type IRouter } from "express";
import healthRouter from "./health";
import elevenLabsRouter from "./elevenlabs";
import ocrRouter from "./ocr";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/elevenlabs", elevenLabsRouter);
router.use("/ocr", ocrRouter);

export default router;
