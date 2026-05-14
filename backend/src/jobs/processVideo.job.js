const path = require("path");
const { promisify } = require("util");
const { execFile } = require("child_process");

const { extractAudioToWav } = require("../services/ffmpeg.service");
const { transcribeWithWhisperCli } = require("../services/stt.service");
const { analyzeTranscript } = require("../services/llm.service");
const { createSegmentsFromTranscript } = require("../services/segment.service");
const { createSubtitleFile } = require("../services/caption.service");

const execFileAsync = promisify(execFile);

function cleanKeywords(keywords) {
  if (!Array.isArray(keywords)) return [];

  const noise = ["啊", "阿", "哦", "嗯", "哇"];

  const flat = keywords
    .flatMap((k) => String(k).split(","))
    .map((k) => k.trim())
    .filter(Boolean);

  const unique = [...new Set(flat)];

  return unique.filter((word) => !noise.includes(word));
}

function buildThumbnailFileName(videoFileName) {
  const ext = path.extname(videoFileName);
  const baseName = path.basename(videoFileName, ext);
  return `${baseName}.jpg`;
}

async function getVideoMetadata(inputPath) {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height:stream_tags=rotate:stream_side_data=rotation",
    "-show_entries",
    "format=duration",
    "-of",
    "json",
    inputPath,
  ]);

  const parsed = JSON.parse(stdout || "{}");
  const stream = parsed?.streams?.[0] ?? {};
  const format = parsed?.format ?? {};

  const rawWidth = Number(stream.width || 0);
  const rawHeight = Number(stream.height || 0);

  const rotateTag = Number(stream?.tags?.rotate || 0);
  const sideDataRotation = Number(
    stream?.side_data_list?.[0]?.rotation ||
      stream?.side_data_list?.[0]?.rotation_angle ||
      0
  );

  const rotation =
    !Number.isNaN(sideDataRotation) && sideDataRotation !== 0
      ? sideDataRotation
      : !Number.isNaN(rotateTag)
      ? rotateTag
      : 0;

  const normalizedRotation = ((rotation % 360) + 360) % 360;
  const isRotatedPortrait =
    normalizedRotation === 90 || normalizedRotation === 270;

  return {
    width: isRotatedPortrait ? rawHeight : rawWidth,
    height: isRotatedPortrait ? rawWidth : rawHeight,
    duration: Number(format.duration || 0),
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function buildSmartCropFilter(width, height) {
  const targetWidth = 640;
  const targetHeight = 360;
  const targetRatio = targetWidth / targetHeight;

  if (!width || !height) {
    return [
      `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease`,
      `pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2:black`,
      `setsar=1`,
    ].join(",");
  }

  const sourceRatio = width / height;

  if (sourceRatio >= targetRatio) {
    return [
      `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=increase`,
      `crop=${targetWidth}:${targetHeight}`,
      `setsar=1`,
    ].join(",");
  }

  return [
    `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease`,
    `pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2:black`,
    `setsar=1`,
  ].join(",");
}

function chooseThumbnailSecond(duration) {
  if (!duration || Number.isNaN(duration)) {
    return 2;
  }

  return clamp(Number((duration * 0.35).toFixed(2)), 1, 8);
}

async function extractThumbnail(videoFileName) {
  const inputPath = path.join(__dirname, "../../../uploads", videoFileName);
  const thumbnailFileName = buildThumbnailFileName(videoFileName);
  const outputPath = path.join(
    __dirname,
    "../../../uploads",
    thumbnailFileName
  );

  const { width, height, duration } = await getVideoMetadata(inputPath);
  const seekSecond = chooseThumbnailSecond(duration);
  const filter = buildSmartCropFilter(width, height);

  await execFileAsync("ffmpeg", [
    "-y",
    "-ss",
    String(seekSecond),
    "-i",
    inputPath,
    "-frames:v",
    "1",
    "-vf",
    filter,
    "-q:v",
    "2",
    outputPath,
  ]);

  return thumbnailFileName;
}

function applyEmotionToSegments(segments, emotion) {
  if (!Array.isArray(segments)) return [];

  return segments.map((seg) => ({
    startSec: Number(seg.startSec || 0),
    endSec: Number(seg.endSec || 0),
    text: String(seg.text || "").trim(),
    emotion: emotion || seg.emotion || "neutral",
  }));
}

async function processVideo({ id, file }) {
  try {
    const thumbnailFile = await extractThumbnail(file);
    const audioFile = await extractAudioToWav(file);

    const sttResult = await transcribeWithWhisperCli(audioFile);
    const transcript =
      typeof sttResult === "string" ? sttResult : sttResult.transcript || "";

    const whisperSegments =
      typeof sttResult === "string" ? [] : sttResult.segments || [];

    const llmResult = await analyzeTranscript(transcript);
    const keywords = cleanKeywords(llmResult?.keywords ?? []);

    const finalEmotion = llmResult?.emotion || "neutral";

    const segments =
      whisperSegments.length > 0
        ? applyEmotionToSegments(whisperSegments, finalEmotion)
        : createSegmentsFromTranscript(transcript, 0, finalEmotion);

    const { subtitleFile } = createSubtitleFile({
      videoId: id,
      transcript,
    });

    return {
      thumbnailFile,
      audioFile,
      transcript,
      summary: llmResult?.summary ?? "",
      emotion: finalEmotion,
      keywords,
      segments,
      subtitleFile,
      status: "DONE",
      error: "",
    };
  } catch (error) {
    console.error("processVideo error:", error);

    return {
      thumbnailFile: "",
      audioFile: "",
      transcript: "",
      summary: "",
      emotion: "neutral",
      keywords: [],
      segments: [],
      subtitleFile: "",
      status: "FAILED",
      error: String(error),
    };
  }
}

module.exports = {
  processVideo,
};
