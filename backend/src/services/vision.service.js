const fs = require("fs/promises");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");
const sharp = require("sharp");
let heicConvert = null;
try {
  heicConvert = require("heic-convert");
} catch {
  heicConvert = null;
}

const execFileAsync = promisify(execFile);
const rootDir = path.join(__dirname, "..", "..", "..");
const uploadsDir = path.join(rootDir, "uploads");

async function fileExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function getVideoMetadata(inputPath) {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height",
    "-show_entries",
    "format=duration",
    "-of",
    "json",
    inputPath,
  ]);

  const parsed = JSON.parse(stdout || "{}");
  const stream = parsed?.streams?.[0] || {};
  const format = parsed?.format || {};

  return {
    width: Number(stream.width || 0),
    height: Number(stream.height || 0),
    durationSec: Number(format.duration || 0),
  };
}

function buildSmartThumbnailFilter(
  videoWidth,
  videoHeight,
  targetWidth = 1280,
  targetHeight = 720
) {
  if (!videoWidth || !videoHeight) {
    return `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease,pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2`;
  }

  const videoRatio = videoWidth / videoHeight;
  const targetRatio = targetWidth / targetHeight;

  if (videoRatio >= targetRatio) {
    return [
      `scale=-2:${targetHeight}`,
      `crop=${targetWidth}:${targetHeight}:(in_w-${targetWidth})/2:0`,
    ].join(",");
  }

  const scaledHeight = Math.round((videoHeight * targetWidth) / videoWidth);
  const maxYOffset = Math.max(0, scaledHeight - targetHeight);
  const topBiasRatio = 0.22;
  const yOffset = Math.round(maxYOffset * topBiasRatio);

  return [
    `scale=${targetWidth}:-2`,
    `crop=${targetWidth}:${targetHeight}:0:${yOffset}`,
  ].join(",");
}

async function createThumbnail({
  inputPath,
  outputPath,
  timeSec,
  targetWidth = 1280,
  targetHeight = 720,
  jpegQuality = 3,
}) {
  const exists = await fileExists(inputPath);
  if (!exists) {
    throw new Error(`Input video not found: ${inputPath}`);
  }

  const meta = await getVideoMetadata(inputPath);
  const durationSec = meta.durationSec || 0;
  const safeTime =
    typeof timeSec === "number"
      ? Math.max(0, Math.min(timeSec, Math.max(durationSec - 0.2, 0)))
      : Math.max(
          Math.min(durationSec * 0.25, Math.max(durationSec - 0.2, 0)),
          0
        );

  const filter = buildSmartThumbnailFilter(
    meta.width,
    meta.height,
    targetWidth,
    targetHeight
  );

  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  await execFileAsync("ffmpeg", [
    "-y",
    "-ss",
    String(safeTime),
    "-i",
    inputPath,
    "-frames:v",
    "1",
    "-vf",
    filter,
    "-q:v",
    String(jpegQuality),
    outputPath,
  ]);

  return {
    outputPath,
    timeSec: safeTime,
    width: meta.width,
    height: meta.height,
    durationSec: meta.durationSec,
    filter,
  };
}

function extractFirstJsonObject(text) {
  const cleaned = String(text || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  return cleaned.slice(start, end + 1);
}

function normalizeEmotion(value) {
  const allowed = ["happy", "sad", "angry", "excited", "calm", "neutral"];
  const normalized = String(value || "neutral")
    .toLowerCase()
    .trim();
  return allowed.includes(normalized) ? normalized : "neutral";
}

function normalizeKeywords(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((v) => String(v).trim()).filter(Boolean))].slice(
    0,
    5
  );
}

async function toOpenAiSupportedJpegBuffer(imagePath) {
  const exists = await fileExists(imagePath);
  if (!exists) {
    throw new Error(`Input image not found: ${imagePath}`);
  }

  const inputBuffer = await fs.readFile(imagePath);

  // First try sharp. This covers png/jpg/jpeg/webp/gif and many normal images.
  try {
    return await sharp(inputBuffer, { failOn: "none" })
      .rotate()
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
  } catch (sharpError) {
    // iPhone photos can be HEIC/HEIF even when saved with a .JPG/.JPEG filename.
    // Some sharp builds cannot decode HEIC, so fall back to heic-convert.
    if (!heicConvert) {
      throw new Error(
        `Image conversion failed. sharp error: ${sharpError.message}. ` +
          "Install HEIC fallback with: npm install heic-convert"
      );
    }

    try {
      const converted = await heicConvert({
        buffer: inputBuffer,
        format: "JPEG",
        quality: 0.9,
      });

      return await sharp(Buffer.from(converted), { failOn: "none" })
        .rotate()
        .jpeg({ quality: 90, mozjpeg: true })
        .toBuffer();
    } catch (heicError) {
      throw new Error(
        `Image conversion failed. sharp error: ${sharpError.message}. ` +
          `heic-convert error: ${heicError.message}`
      );
    }
  }
}

async function analyzeImage(fileName) {
  if (!process.env.OPENAI_API_KEY) {
    return {
      summary: "The image captures a personal daily moment.",
      keywords: ["photo", "daily life", "memory"],
      emotion: "neutral",
    };
  }

  const imagePath = path.isAbsolute(fileName)
    ? fileName
    : path.join(uploadsDir, fileName);

  const jpegBuffer = await toOpenAiSupportedJpegBuffer(imagePath);
  const base64 = jpegBuffer.toString("base64");
  const mimeType = "image/jpeg";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "Analyze personal diary images. Return only valid JSON. Allowed emotion values: happy, sad, angry, excited, calm, neutral. Summary and keywords must be in English.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: 'Return JSON only. Schema: {"summary":"one concise English sentence","keywords":["3 to 5 short English tags"],"emotion":"happy|sad|angry|excited|calm|neutral"}',
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
              },
            },
          ],
        },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `OpenAI vision failed: ${response.status} ${JSON.stringify(data)}`
    );
  }

  const raw = data?.choices?.[0]?.message?.content || "";
  const jsonText = extractFirstJsonObject(raw);
  if (!jsonText)
    throw new Error(`No JSON object found in vision response: ${raw}`);

  const parsed = JSON.parse(jsonText);
  return {
    summary: String(parsed.summary || "").trim(),
    keywords: normalizeKeywords(parsed.keywords),
    emotion: normalizeEmotion(parsed.emotion),
  };
}

module.exports = {
  getVideoMetadata,
  buildSmartThumbnailFilter,
  createThumbnail,
  analyzeImage,
};
