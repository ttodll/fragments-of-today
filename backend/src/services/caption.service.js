const fs = require("fs");
const path = require("path");

const derivedDir = path.join(__dirname, "..", "..", "..", "derived");

function pad(num, size = 2) {
  return String(num).padStart(size, "0");
}

function formatTimestamp(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const milliseconds = Math.round((safe - Math.floor(safe)) * 1000);

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(
    milliseconds,
    3
  )}`;
}

function createSubtitleFile({ videoId, transcript }) {
  const subtitleFile = `${videoId}.vtt`;
  const outputPath = path.join(derivedDir, subtitleFile);

  const lines = String(transcript || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let content = "WEBVTT\n\n";

  if (lines.length > 0) {
    for (let i = 0; i < lines.length; i += 1) {
      const startSec = i;
      const endSec = i + 1;

      content += `${i + 1}\n`;
      content += `${formatTimestamp(startSec)} --> ${formatTimestamp(
        endSec
      )}\n`;
      content += `${lines[i]}\n\n`;
    }
  }

  if (!fs.existsSync(derivedDir)) {
    fs.mkdirSync(derivedDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, content, "utf8");

  return {
    subtitleFile,
    outputPath,
  };
}

module.exports = {
  createSubtitleFile,
};
