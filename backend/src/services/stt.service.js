const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const rootDir = path.join(__dirname, "..", "..", "..");
const derivedDir = path.join(rootDir, "derived");
const modelsDir = path.join(rootDir, "models");

function resolveWavPath(wavInput) {
  if (path.isAbsolute(wavInput)) {
    return wavInput;
  }

  return path.join(derivedDir, wavInput);
}

function normalizeOpenAISegments(segments) {
  if (!Array.isArray(segments)) return [];

  return segments
    .map((seg) => ({
      startSec: Number(seg.start || 0),
      endSec: Number(seg.end || 0),
      text: String(seg.text || "").trim(),
      emotion: "neutral",
    }))
    .filter((seg) => seg.text.length > 0);
}

async function transcribeWithOpenAI(wavInput) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const wavPath = resolveWavPath(wavInput);
  const buffer = fs.readFileSync(wavPath);

  const formData = new FormData();
  formData.append("model", process.env.OPENAI_STT_MODEL || "whisper-1");
  formData.append(
    "file",
    new Blob([buffer], { type: "audio/wav" }),
    path.basename(wavPath)
  );

  // 핵심: text가 아니라 verbose_json
  formData.append("response_format", "verbose_json");

  const response = await fetch(
    "https://api.openai.com/v1/audio/transcriptions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `OpenAI STT failed: ${response.status} ${JSON.stringify(data)}`
    );
  }

  const transcript = String(data.text || "").trim();
  const segments = normalizeOpenAISegments(data.segments);

  return {
    transcript,
    segments,
  };
}

function transcribeWithLocalWhisper(wavInput) {
  return new Promise((resolve, reject) => {
    const wavPath = resolveWavPath(wavInput);
    const modelPath = path.join(modelsDir, "ggml-medium.bin");

    const baseName = path.basename(wavPath, path.extname(wavPath));
    const outputPrefix = path.join(derivedDir, baseName);

    const args = [
      "-m",
      modelPath,
      "-f",
      wavPath,
      "-l",
      "auto",
      "-otxt",
      "-of",
      outputPrefix,
    ];

    const whisper = spawn("whisper-cli", args);

    let err = "";

    whisper.stderr.on("data", (data) => {
      err += data.toString();
    });

    whisper.on("error", (error) => {
      reject(error);
    });

    whisper.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(err));
        return;
      }

      const txtPath = outputPrefix + ".txt";

      try {
        const transcript = fs.readFileSync(txtPath, "utf-8").trim();

        resolve({
          transcript,
          segments: [
            {
              startSec: 0,
              endSec: 1,
              text: transcript,
              emotion: "neutral",
            },
          ],
        });
      } catch (error) {
        reject(new Error("transcript file not found"));
      }
    });
  });
}

async function transcribeWithWhisperCli(wavInput) {
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log("Calling OpenAI STT with timestamps...");
      return await transcribeWithOpenAI(wavInput);
    } catch (error) {
      console.error(
        "OpenAI STT failed. Falling back to local whisper-cli:",
        error.message
      );
    }
  }

  return transcribeWithLocalWhisper(wavInput);
}

module.exports = {
  transcribeWithWhisperCli,
  transcribeWithOpenAI,
  transcribeWithLocalWhisper,
};
