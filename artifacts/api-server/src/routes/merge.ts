import { Router, type IRouter } from "express";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import * as fs from "fs";

// Use system ffmpeg binary
ffmpeg.setFfmpegPath(
  process.env["FFMPEG_PATH"] ??
  "/nix/store/x5hwjkyng8385q1pqhz8wyqkq0izmhpi-replit-runtime-path/bin/ffmpeg"
);
import * as path from "path";
import * as os from "os";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.use(requireAuth);

// Merge multiple audio chunks into one MP3 with 100ms crossfade
router.post("/audio", upload.array("chunks"), async (req, res) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pronounce-merge-"));
  const chunkPaths: string[] = [];

  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ error: "No audio chunks provided" });
      return;
    }

    // Write each chunk to a temp file
    for (let i = 0; i < files.length; i++) {
      const chunkPath = path.join(tmpDir, `chunk_${i}.mp3`);
      fs.writeFileSync(chunkPath, files[i].buffer);
      chunkPaths.push(chunkPath);
    }

    if (chunkPaths.length === 1) {
      // Single chunk — just return it directly
      const data = fs.readFileSync(chunkPaths[0]);
      res.set("Content-Type", "audio/mpeg");
      res.set("Content-Disposition", "attachment; filename=\"pronounce_session.mp3\"");
      res.send(data);
      return;
    }

    // Build FFmpeg filter for crossfade merging
    const outputPath = path.join(tmpDir, "merged.mp3");
    const crossfadeMs = 100;
    const crossfadeSec = crossfadeMs / 1000;

    await new Promise<void>((resolve, reject) => {
      let cmd = ffmpeg();
      chunkPaths.forEach((p) => { cmd = cmd.input(p); });

      // Build acrossfade filter chain
      let filterComplex = "";
      let prevOutput = "[0:a]";
      for (let i = 1; i < chunkPaths.length; i++) {
        const nextOutput = i < chunkPaths.length - 1 ? `[cf${i}]` : "[out]";
        filterComplex += `${prevOutput}[${i}:a]acrossfade=d=${crossfadeSec}:c1=tri:c2=tri${nextOutput};`;
        prevOutput = `[cf${i}]`;
      }
      // Remove trailing semicolon
      filterComplex = filterComplex.replace(/;$/, "");

      cmd
        .complexFilter(filterComplex)
        .outputOptions(["-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2"])
        .output(outputPath)
        .on("end", () => resolve())
        .on("error", (err: Error) => reject(err))
        .run();
    });

    const merged = fs.readFileSync(outputPath);
    res.set("Content-Type", "audio/mpeg");
    res.set("Content-Disposition", "attachment; filename=\"pronounce_session.mp3\"");
    res.send(merged);
  } catch (err) {
    req.log.error({ err }, "Merge audio error");
    res.status(500).json({ error: "Failed to merge audio" });
  } finally {
    // Clean up temp files
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
});

export default router;
