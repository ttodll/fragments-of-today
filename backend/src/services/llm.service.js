const FINAL_EMOTIONS = ["happy", "sad", "angry", "excited", "calm", "neutral"];

const GENERIC_KEYWORDS = new Set([
  "mood",
  "emotion",
  "feeling",
  "feelings",
  "daily",
  "moment",
  "life",
  "video",
  "clip",
  "scene",
  "person",
  "speaker",
  "conversation",
  "transcript",
  "record",
]);

const EMOTION_ALIASES = {
  happy: "happy",
  joy: "happy",
  joyful: "happy",
  cheerful: "happy",
  positive: "happy",
  pleased: "happy",
  content: "happy",
  delighted: "happy",
  satisfied: "happy",

  sad: "sad",
  depressed: "sad",
  gloomy: "sad",
  disappointed: "sad",
  sorrowful: "sad",
  miserable: "sad",

  angry: "angry",
  mad: "angry",
  frustration: "angry",
  frustrated: "angry",
  irritated: "angry",
  annoyed: "angry",
  furious: "angry",
  rage: "angry",
  upset: "angry",

  excited: "excited",
  energetic: "excited",
  thrilled: "excited",
  hyped: "excited",
  enthusiastic: "excited",
  eager: "excited",

  calm: "calm",
  peaceful: "calm",
  relaxed: "calm",
  soft: "calm",
  gentle: "calm",
  quiet: "calm",
  serene: "calm",
  nostalgic: "calm",

  neutral: "neutral",
  ordinary: "neutral",
  normal: "neutral",
  plain: "neutral",
};

const EMOTION_HINTS = {
  angry: [
    "화나",
    "화난",
    "열받",
    "빡쳐",
    "짜증",
    "짜증나",
    "답답",
    "억울",
    "싫어",
    "불만",
    "귀찮",
    "스트레스",

    "生气",
    "愤怒",
    "烦",
    "烦死",
    "烦躁",
    "气死",
    "讨厌",
    "不爽",
    "崩溃",
    "郁闷",
    "火大",
    "恼火",

    "angry",
    "mad",
    "annoyed",
    "annoying",
    "irritated",
    "irritating",
    "frustrated",
    "frustrating",
    "awful",
    "terrible",
    "hate",
    "pissed",
  ],
  sad: [
    "슬퍼",
    "슬프",
    "우울",
    "눈물",
    "힘들",
    "외로",
    "허무",
    "속상",
    "지쳤",
    "지치",
    "무기력",

    "难过",
    "伤心",
    "悲伤",
    "想哭",
    "哭了",
    "低落",
    "失落",
    "孤独",
    "心累",
    "很累",
    "沮丧",

    "sad",
    "down",
    "depressed",
    "heartbroken",
    "lonely",
    "tired",
    "exhausted",
    "empty",
    "crying",
  ],
  excited: [
    "신나",
    "신난",
    "흥분",
    "대박",
    "미쳤다",
    "재밌다",
    "재밌어",
    "소름",
    "가자",
    "너무 좋다",

    "兴奋",
    "激动",
    "太棒了",
    "好玩",
    "好开心",
    "冲",
    "厉害",
    "爽",
    "期待",
    "开心死了",

    "excited",
    "amazing",
    "awesome",
    "thrilled",
    "hyped",
    "let's go",
    "so fun",
    "can't wait",
    "wow",
  ],
  happy: [
    "행복",
    "좋아",
    "좋다",
    "기쁘",
    "즐거",
    "웃기",
    "웃겨",
    "웃음",
    "만족",
    "뿌듯",
    "기분 좋",

    "开心",
    "高兴",
    "幸福",
    "快乐",
    "满足",
    "不错",
    "很棒",
    "喜欢",
    "愉快",

    "happy",
    "glad",
    "great",
    "nice",
    "good",
    "love this",
    "lovely",
    "fun",
    "pleased",
  ],
  calm: [
    "차분",
    "평온",
    "잔잔",
    "편안",
    "조용",
    "고요",
    "괜찮",
    "무난",
    "평범",
    "추억",
    "그리워",

    "平静",
    "安静",
    "放松",
    "轻松",
    "舒服",
    "温柔",
    "安稳",
    "平淡",
    "怀念",
    "安宁",

    "calm",
    "peaceful",
    "quiet",
    "relaxed",
    "gentle",
    "soft",
    "serene",
    "nostalgic",
    "okay",
    "fine",
  ],
};

function sanitizeTranscript(transcript) {
  if (!transcript) return "";

  return String(transcript)
    .replace(/\u0000/g, " ")
    .replace(/```/g, " ")
    .replace(/[{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2200);
}

function scoreEmotionHints(text) {
  const scores = {
    happy: 0,
    sad: 0,
    angry: 0,
    excited: 0,
    calm: 0,
    neutral: 0,
  };

  for (const [emotion, hints] of Object.entries(EMOTION_HINTS)) {
    for (const hint of hints) {
      if (text.includes(String(hint).toLowerCase())) {
        scores[emotion] += hint.length >= 3 ? 2 : 1;
      }
    }
  }

  return scores;
}

function inferEmotionFromTranscript(transcript) {
  const text = String(transcript || "")
    .toLowerCase()
    .trim();
  if (!text) return "neutral";

  const scores = scoreEmotionHints(text);
  const priority = ["angry", "sad", "excited", "happy", "calm"];

  let bestEmotion = "neutral";
  let bestScore = 0;

  for (const emotion of priority) {
    if (scores[emotion] > bestScore) {
      bestEmotion = emotion;
      bestScore = scores[emotion];
    }
  }

  return bestScore === 0 ? "neutral" : bestEmotion;
}

function mapEmotionToFinalSet(emotion, transcript = "") {
  const raw = typeof emotion === "string" ? emotion.trim().toLowerCase() : "";
  const normalized = EMOTION_ALIASES[raw] || "";
  const inferred = inferEmotionFromTranscript(transcript);

  if (!normalized) {
    return inferred;
  }

  if (normalized === "neutral" && inferred !== "neutral") {
    return inferred;
  }

  return normalized;
}

function normalizeSummary(summary) {
  if (typeof summary !== "string") return "";
  return summary.replace(/\s+/g, " ").trim().slice(0, 220);
}

function isMostlyCJK(text) {
  const source = String(text || "");
  const cjk = (source.match(/[\u3400-\u9FFF]/g) || []).length;
  return cjk >= Math.max(2, Math.floor(source.length * 0.08));
}

function isMostlyKorean(text) {
  const source = String(text || "");
  const hangul = (source.match(/[가-힣]/g) || []).length;
  return hangul >= Math.max(2, Math.floor(source.length * 0.08));
}

function extractMeaningfulTokens(text) {
  const source = String(text || "").trim();
  if (!source) return [];

  if (isMostlyKorean(source) || isMostlyCJK(source)) {
    const phrases = source
      .split(/[.,!?;:()[\]{}"“”'‘’、，。！？；：/\-\n\r]+/)
      .map((v) => v.trim())
      .filter(Boolean)
      .filter((v) => v.length >= 2 && v.length <= 16);

    return [...new Set(phrases)];
  }

  const words = source
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((v) => v.trim())
    .filter(Boolean)
    .filter((v) => v.length >= 3 && v.length <= 20);

  return [...new Set(words)];
}

function buildKeywordFallbackByEmotion(emotion, transcript) {
  const tokens = extractMeaningfulTokens(transcript).slice(0, 8);

  const base = {
    happy: ["positive moment", "daily life", "pleasant mood"],
    sad: ["low mood", "daily life", "emotional moment"],
    angry: ["frustration", "complaint", "daily life"],
    excited: ["energetic moment", "strong reaction", "daily life"],
    calm: ["quiet moment", "daily life", "gentle mood"],
    neutral: ["daily life", "conversation", "personal moment"],
  };

  const result = [...base[emotion]];
  for (const token of tokens) {
    const normalized = token.toLowerCase();
    if (GENERIC_KEYWORDS.has(normalized)) continue;
    if (result.length >= 5) break;
    result.push(token);
  }

  return result.slice(0, 5);
}

function normalizeKeywords(keywords, transcript, emotion = "neutral") {
  const result = [];
  const seen = new Set();

  if (Array.isArray(keywords)) {
    for (const item of keywords) {
      if (typeof item !== "string") continue;

      const splitItems = item
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);

      for (const part of splitItems) {
        const normalized = part.toLowerCase();
        if (seen.has(normalized)) continue;
        if (GENERIC_KEYWORDS.has(normalized)) continue;

        seen.add(normalized);
        result.push(part);

        if (result.length >= 5) break;
      }

      if (result.length >= 5) break;
    }
  }

  if (result.length >= 3) {
    return result.slice(0, 5);
  }

  return buildKeywordFallbackByEmotion(emotion, transcript);
}

function extractFirstJsonObject(text) {
  if (!text) return null;

  const cleaned = String(text)
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < cleaned.length; i += 1) {
    const ch = cleaned[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === "\\") {
      escaped = true;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (ch === "{") depth += 1;
    if (ch === "}") depth -= 1;

    if (depth === 0) {
      return cleaned.slice(start, i + 1);
    }
  }

  return null;
}

function buildMessages(transcript, retry = false) {
  if (!retry) {
    return [
      {
        role: "system",
        content: [
          "You analyze short personal video transcripts.",
          "The transcript may be in Korean, Chinese, English, or mixed languages.",
          "Infer the dominant emotional tone from wording, attitude, and context.",
          "Return only one valid JSON object.",
          "Do not use markdown.",
          "Allowed emotion values: happy, sad, angry, excited, calm, neutral.",
          "Summary and keywords must always be written in English.",
        ].join(" "),
      },
      {
        role: "user",
        content: [
          "Analyze the following transcript.",
          "Output JSON only.",
          'Schema: {"summary":"...","keywords":["..."],"emotion":"..."}',
          "Rules:",
          "1) summary: exactly 1 concise sentence in English.",
          "2) keywords: 3 to 5 short English keywords or short phrases.",
          "3) emotion: choose exactly one from happy, sad, angry, excited, calm, neutral.",
          "4) Use the speaker's actual tone. Do not overstate emotion if the tone is mild.",
          "5) If the transcript is mixed or ambiguous, choose the most dominant emotional tone.",
          `Transcript: ${transcript}`,
        ].join("\n"),
      },
    ];
  }

  return [
    {
      role: "system",
      content:
        "Return only valid JSON. Summary and keywords must be in English.",
    },
    {
      role: "user",
      content: [
        'Schema: {"summary":"...","keywords":["..."],"emotion":"..."}',
        "Allowed emotions: happy, sad, angry, excited, calm, neutral.",
        `Transcript: ${transcript}`,
      ].join("\n"),
    },
  ];
}

async function callOllama(messages) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "qwen2.5:3b";

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: false,
      options: {
        temperature: 0.1,
        top_p: 0.85,
      },
      messages,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Ollama request failed: ${response.status} ${text}`);
  }

  return response.json();
}

function parseAnalysisResponse(data, transcript) {
  const rawText = data?.message?.content?.trim() || "";
  const jsonText = extractFirstJsonObject(rawText);

  if (!jsonText) {
    throw new Error(`No JSON object found in response: ${rawText}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error(`Failed to parse JSON: ${rawText}`);
  }

  const mappedEmotion = mapEmotionToFinalSet(parsed.emotion, transcript);
  const summary = normalizeSummary(parsed.summary);
  const keywords = normalizeKeywords(
    parsed.keywords,
    transcript,
    mappedEmotion
  );

  if (!summary) {
    throw new Error("Invalid summary");
  }

  if (!Array.isArray(keywords) || keywords.length === 0) {
    throw new Error("Invalid keywords");
  }

  return {
    summary,
    keywords: keywords.slice(0, 5),
    emotion: mappedEmotion,
  };
}

function buildFallbackSummary(emotion) {
  switch (emotion) {
    case "happy":
      return "The speaker sounds positive and seems to be enjoying the moment.";
    case "sad":
      return "The speaker sounds emotionally low or heavy in this moment.";
    case "angry":
      return "The speaker sounds irritated, frustrated, or openly dissatisfied.";
    case "excited":
      return "The speaker sounds energized and strongly engaged in the moment.";
    case "calm":
      return "The speaker sounds calm, quiet, or emotionally steady.";
    default:
      return "The clip captures an ordinary personal moment without a strong emotional shift.";
  }
}

function buildFallbackFromTranscript(transcript) {
  const emotion = inferEmotionFromTranscript(transcript);

  return {
    summary: buildFallbackSummary(emotion),
    keywords: buildKeywordFallbackByEmotion(emotion, transcript),
    emotion,
  };
}

async function callOpenAITranscriptAnalysis(transcript) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_LLM_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: [
            "You analyze short personal video transcripts.",
            "The transcript may be in Korean, Chinese, English, or mixed languages.",
            "Return only one valid JSON object. Do not use markdown.",
            "Allowed emotion values: happy, sad, angry, excited, calm, neutral.",
            "Summary and keywords must always be written in English.",
          ].join(" "),
        },
        {
          role: "user",
          content: [
            "Analyze the following transcript.",
            'Schema: {"summary":"...","keywords":["..."],"emotion":"..."}',
            "Rules:",
            "1) summary: exactly 1 concise sentence in English.",
            "2) keywords: 3 to 5 short English keywords or short phrases.",
            "3) emotion: choose exactly one from happy, sad, angry, excited, calm, neutral.",
            `Transcript: ${transcript}`,
          ].join("\n"),
        },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `OpenAI LLM failed: ${response.status} ${JSON.stringify(data)}`
    );
  }

  const rawText = data?.choices?.[0]?.message?.content?.trim() || "";
  const jsonText = extractFirstJsonObject(rawText);
  if (!jsonText) {
    throw new Error(`No JSON object found in OpenAI response: ${rawText}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error(`Failed to parse OpenAI JSON: ${rawText}`);
  }

  const mappedEmotion = mapEmotionToFinalSet(parsed.emotion, transcript);
  const summary = normalizeSummary(parsed.summary);
  const keywords = normalizeKeywords(
    parsed.keywords,
    transcript,
    mappedEmotion
  );

  return {
    summary: summary || buildFallbackSummary(mappedEmotion),
    keywords: keywords.slice(0, 5),
    emotion: mappedEmotion,
  };
}

async function analyzeTranscript(transcript) {
  if (!transcript || !String(transcript).trim()) {
    return {
      summary: "",
      keywords: [],
      emotion: "neutral",
    };
  }

  const sanitized = sanitizeTranscript(transcript);

  if (process.env.OPENAI_API_KEY) {
    try {
      return await callOpenAITranscriptAnalysis(sanitized);
    } catch (openAiError) {
      console.error(
        "OpenAI transcript analysis failed. Falling back to local Ollama:",
        openAiError.message
      );
    }
  }

  try {
    const first = await callOllama(buildMessages(sanitized, false));
    return parseAnalysisResponse(first, sanitized);
  } catch (firstError) {
    try {
      const second = await callOllama(buildMessages(sanitized, true));
      return parseAnalysisResponse(second, sanitized);
    } catch (secondError) {
      console.error("LLM retry failed:", {
        firstError: firstError.message,
        secondError: secondError.message,
      });

      return buildFallbackFromTranscript(sanitized);
    }
  }
}

module.exports = {
  FINAL_EMOTIONS,
  inferEmotionFromTranscript,
  mapEmotionToFinalSet,
  analyzeTranscript,
};
