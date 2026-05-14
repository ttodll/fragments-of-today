const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const uploadsDir = path.join(__dirname, "../../../uploads");
const derivedDir = path.join(__dirname, "../../../derived");

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function resolveInputPath(input) {
  if (!input) return input;

  if (path.isAbsolute(input)) {
    return input;
  }

  const uploadPath = path.join(uploadsDir, input);
  if (fs.existsSync(uploadPath)) {
    return uploadPath;
  }

  return input;
}

function resolveOutputPath(output) {
  if (!output) return output;

  if (path.isAbsolute(output)) {
    return output;
  }

  ensureDir(derivedDir);
  return path.join(derivedDir, output);
}

function isImageFile(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  return [".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif"].includes(
    ext
  );
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args);

    let stderr = "";

    ffmpeg.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    ffmpeg.on("error", (error) => {
      reject(error);
    });

    ffmpeg.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg failed (code=${code}). ${stderr}`));
        return;
      }

      resolve();
    });
  });
}

async function extractAudioToWav(inputPath, outputPath) {
  const resolvedInputPath = resolveInputPath(inputPath);

  const finalOutputPath =
    outputPath ||
    path.join(
      derivedDir,
      `${path.basename(resolvedInputPath, path.extname(resolvedInputPath))}.wav`
    );

  ensureDir(path.dirname(finalOutputPath));

  if (isImageFile(resolvedInputPath)) {
    throw new Error("Cannot extract audio from image file");
  }

  await runFfmpeg([
    "-y",
    "-i",
    resolvedInputPath,
    "-vn",
    "-acodec",
    "pcm_s16le",
    "-ac",
    "1",
    "-ar",
    "16000",
    finalOutputPath,
  ]);

  return finalOutputPath;
}

async function createThumbnail(inputPath, outputPath) {
  const resolvedInputPath = resolveInputPath(inputPath);

  const finalOutputPath =
    outputPath ||
    path.join(
      uploadsDir,
      `${path.basename(resolvedInputPath, path.extname(resolvedInputPath))}.jpg`
    );

  ensureDir(path.dirname(finalOutputPath));

  if (isImageFile(resolvedInputPath)) {
    await runFfmpeg([
      "-y",
      "-i",
      resolvedInputPath,
      "-vf",
      "scale=640:-2",
      "-frames:v",
      "1",
      finalOutputPath,
    ]);

    return finalOutputPath;
  }

  await runFfmpeg([
    "-y",
    "-i",
    resolvedInputPath,
    "-ss",
    "00:00:01",
    "-vframes",
    "1",
    "-vf",
    "scale=640:-2",
    finalOutputPath,
  ]);

  return finalOutputPath;
}

module.exports = {
  extractAudioToWav,
  createThumbnail,
};
