const { mapEmotionToFinalSet } = require("./llm.service");

function splitTranscriptLines(transcript) {
  return String(transcript || "")
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);
}

function inferSegmentEmotion(text, fallbackEmotion = "neutral") {
  return mapEmotionToFinalSet(fallbackEmotion, text);
}

function createSegmentsFromTranscript(
  transcript,
  durationSec,
  fallbackEmotion = "neutral"
) {
  const chunks = splitTranscriptLines(transcript);

  if (chunks.length === 0) return [];

  const safeDurationSec =
    typeof durationSec === "number" && durationSec > 0 ? durationSec : 0;

  if (safeDurationSec === 0) {
    return chunks.map((text, index) => ({
      startSec: index,
      endSec: index + 1,
      text,
      emotion: inferSegmentEmotion(text, fallbackEmotion),
    }));
  }

  const segmentDuration = safeDurationSec / chunks.length;

  return chunks.map((text, index) => {
    const startSec = Math.floor(index * segmentDuration);
    const endSec =
      index === chunks.length - 1
        ? Math.ceil(safeDurationSec)
        : Math.floor((index + 1) * segmentDuration);

    return {
      startSec,
      endSec: Math.max(endSec, startSec + 1),
      text,
      emotion: inferSegmentEmotion(text, fallbackEmotion),
    };
  });
}

function mergeShortAdjacentSegments(segments, minDurationSec = 2) {
  if (!Array.isArray(segments) || segments.length === 0) return [];

  const merged = [];

  for (const current of segments) {
    const prev = merged[merged.length - 1];
    const currentDuration = Math.max(
      0,
      Number(current.endSec || 0) - Number(current.startSec || 0)
    );

    if (
      prev &&
      currentDuration < minDurationSec &&
      prev.emotion === current.emotion
    ) {
      prev.endSec = Math.max(prev.endSec, current.endSec);
      prev.text = `${prev.text} ${current.text}`.trim();
      continue;
    }

    merged.push({ ...current });
  }

  return merged;
}

module.exports = {
  createSegmentsFromTranscript,
  inferSegmentEmotion,
  mergeShortAdjacentSegments,
};
