const path = require("path");
const fs = require("fs/promises");
const sharp = require("sharp");
const { analyzeImage } = require("../services/vision.service");

const uploadsDir = path.join(__dirname, "../../../uploads");

function cleanKeywords(keywords) {
  if (!Array.isArray(keywords)) return [];

  const flat = keywords
    .flatMap((k) => String(k).split(","))
    .map((k) => k.trim())
    .filter(Boolean);

  return [...new Set(flat)].slice(0, 8);
}

function buildFallbackAnalysis(error) {
  return {
    summary:
      "The image captures a personal daily moment. Detailed AI image analysis was not available for this upload.",
    emotion: "neutral",
    keywords: ["photo", "daily life", "memory"],
    error: error ? String(error?.message || error) : "",
  };
}

function buildImageThumbnailFileName(fileName) {
  const ext = path.extname(fileName);
  const baseName = path.basename(fileName, ext);
  return `${baseName}.thumb.jpg`;
}

async function convertHeicToJpegBuffer(inputBuffer) {
  const heicConvert = require("heic-convert");
  return Buffer.from(
    await heicConvert({
      buffer: inputBuffer,
      format: "JPEG",
      quality: 0.9,
    })
  );
}

async function readImageAsJpegBuffer(inputPath) {
  try {
    return await sharp(inputPath, { failOn: "none" })
      .rotate()
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
  } catch (sharpError) {
    const inputBuffer = await fs.readFile(inputPath);
    const jpegBuffer = await convertHeicToJpegBuffer(inputBuffer);

    return sharp(jpegBuffer, { failOn: "none" })
      .rotate()
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
  }
}

async function createImageThumbnail(fileName) {
  const inputPath = path.join(uploadsDir, fileName);
  const thumbnailFile = buildImageThumbnailFileName(fileName);
  const outputPath = path.join(uploadsDir, thumbnailFile);

  try {
    const jpegBuffer = await readImageAsJpegBuffer(inputPath);

    await sharp(jpegBuffer, { failOn: "none" })
      .resize(640, 360, {
        fit: "cover",
        position: "attention",
      })
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(outputPath);

    return thumbnailFile;
  } catch (error) {
    console.error(`createImageThumbnail failed for ${fileName}:`, error);
    return fileName;
  }
}

async function processImage({ id, file }) {
  const thumbnailFile = await createImageThumbnail(file);

  try {
    const analysis = await analyzeImage(file);
    const keywords = cleanKeywords(analysis?.keywords || analysis?.tags || []);

    return {
      thumbnailFile,
      audioFile: "",
      transcript: "",
      summary: analysis?.summary || "The image captures a personal moment.",
      emotion: analysis?.emotion || "neutral",
      keywords: keywords.length ? keywords : ["photo", "memory"],
      segments: [],
      subtitleFile: "",
      status: "DONE",
      error: "",
    };
  } catch (error) {
    console.error(`processImage error for video ${id}:`, error);

    const fallback = buildFallbackAnalysis(error);

    return {
      thumbnailFile,
      audioFile: "",
      transcript: "",
      summary: fallback.summary,
      emotion: fallback.emotion,
      keywords: fallback.keywords,
      segments: [],
      subtitleFile: "",
      status: "DONE",
      error: fallback.error,
    };
  }
}

module.exports = {
  processImage,
};
