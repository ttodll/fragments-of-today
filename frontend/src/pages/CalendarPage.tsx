import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCalendarSummary,
  getCalendarVideosByDate,
  type CalendarSummaryItem,
} from "../api/calendar";
import type { VideoListItem } from "../types/video";
import styles from "./CalendarPage.module.css";

const FILE_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api"
).replace("/api", "");

type EmotionColor = "happy" | "sad" | "angry" | "neutral" | "excited" | "calm";

type CalendarCell = {
  key: string;
  date: Date;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  count: number;
  emotion: EmotionColor;
};

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${year}-${month}`;
}

function formatFullDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatMonthLabel(date: Date) {
  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "long",
  });
}

function formatDayLabel(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function formatTags(tags?: string[]) {
  return tags?.length ? tags.join(", ") : "-";
}

function normalizeEmotion(emotion?: string): EmotionColor {
  const value = (emotion || "").trim().toLowerCase();

  if (!value) return "neutral";

  if (
    value.includes("happy") ||
    value.includes("joy") ||
    value.includes("glad") ||
    value.includes("pleased") ||
    value.includes("delighted") ||
    value.includes("content")
  ) {
    return "happy";
  }

  if (
    value.includes("sad") ||
    value.includes("down") ||
    value.includes("depressed") ||
    value.includes("lonely") ||
    value.includes("blue") ||
    value.includes("unhappy")
  ) {
    return "sad";
  }

  if (
    value.includes("angry") ||
    value.includes("mad") ||
    value.includes("frustrat") ||
    value.includes("annoy") ||
    value.includes("irritat") ||
    value.includes("upset") ||
    value.includes("rage")
  ) {
    return "angry";
  }

  if (
    value.includes("excited") ||
    value.includes("energetic") ||
    value.includes("thrilled") ||
    value.includes("hyped") ||
    value.includes("enthusiastic")
  ) {
    return "excited";
  }

  if (
    value.includes("calm") ||
    value.includes("peace") ||
    value.includes("peaceful") ||
    value.includes("relaxed") ||
    value.includes("quiet") ||
    value.includes("serene")
  ) {
    return "calm";
  }

  return "neutral";
}

function getStatusClassName(status?: string) {
  switch (status) {
    case "DONE":
      return styles.statusDone;
    case "FAILED":
      return styles.statusFailed;
    case "PROCESSING":
      return styles.statusProcessing;
    default:
      return styles.statusDefault;
  }
}

function getStatusLabel(status?: string) {
  switch (status) {
    case "DONE":
      return "Done";
    case "FAILED":
      return "Failed";
    case "PROCESSING":
      return "Processing";
    case "UPLOADED":
      return "Uploaded";
    default:
      return status || "-";
  }
}

function buildThumbnailUrl(fileName?: string) {
  if (!fileName) return "";

  const dotIndex = fileName.lastIndexOf(".");
  const baseName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
  return `${FILE_BASE_URL}/files/${baseName}.jpg`;
}

function buildVideoUrl(fileName?: string) {
  if (!fileName) return "";
  return `${FILE_BASE_URL}/files/${fileName}`;
}

function Thumbnail({ video }: { video: VideoListItem }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!video.fileName) {
    return <div className={styles.thumbnailFallback}>No Preview</div>;
  }

  const thumbnailUrl = buildThumbnailUrl(video.fileName);
  const videoUrl = buildVideoUrl(video.fileName);

  return (
    <div className={styles.thumbnailWrapper}>
      {!imageFailed ? (
        <img
          src={thumbnailUrl}
          alt={`Video ${video.id} thumbnail`}
          className={styles.thumbnail}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <video
          src={videoUrl}
          className={styles.thumbnail}
          muted
          preload="metadata"
        />
      )}
    </div>
  );
}

function buildCalendarCells(
  visibleMonth: Date,
  selectedDate: string,
  countsByDate: Map<string, number>,
  emotionByDate: Map<string, EmotionColor>
) {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());

  const end = new Date(lastDay);
  end.setDate(lastDay.getDate() + (6 - lastDay.getDay()));

  const today = toDateInputValue(new Date());
  const cells: CalendarCell[] = [];

  for (
    const current = new Date(start);
    current <= end;
    current.setDate(current.getDate() + 1)
  ) {
    const key = toDateInputValue(current);

    cells.push({
      key,
      date: new Date(current),
      inCurrentMonth: current.getMonth() === month,
      isToday: key === today,
      isSelected: key === selectedDate,
      count: countsByDate.get(key) ?? 0,
      emotion: emotionByDate.get(key) ?? "neutral",
    });
  }

  return cells;
}

export default function CalendarPage() {
  const [summaryItems, setSummaryItems] = useState<CalendarSummaryItem[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<VideoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dayLoading, setDayLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const today = useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(() =>
    toDateInputValue(today)
  );

  useEffect(() => {
    async function fetchSummary() {
      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getCalendarSummary(toMonthValue(visibleMonth));
        setSummaryItems(data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load calendar.";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    }

    void fetchSummary();
  }, [visibleMonth]);

  useEffect(() => {
    async function fetchDayVideos() {
      try {
        setDayLoading(true);
        setErrorMessage("");
        const data = await getCalendarVideosByDate(selectedDate);
        setSelectedVideos(data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load videos.";
        setErrorMessage(message);
      } finally {
        setDayLoading(false);
      }
    }

    void fetchDayVideos();
  }, [selectedDate]);

  const countsByDate = useMemo(() => {
    const map = new Map<string, number>();

    summaryItems.forEach((item) => {
      map.set(item.date, item.count);
    });

    return map;
  }, [summaryItems]);

  const emotionByDate = useMemo(() => {
    const map = new Map<string, EmotionColor>();

    summaryItems.forEach((item) => {
      map.set(item.date, normalizeEmotion(item.emotion));
    });

    return map;
  }, [summaryItems]);

  const totalVideos = useMemo(() => {
    return summaryItems.reduce((sum, item) => sum + item.count, 0);
  }, [summaryItems]);

  const calendarCells = useMemo(() => {
    return buildCalendarCells(
      visibleMonth,
      selectedDate,
      countsByDate,
      emotionByDate
    );
  }, [visibleMonth, selectedDate, countsByDate, emotionByDate]);

  function handlePreviousMonth() {
    setVisibleMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  }

  function handleNextMonth() {
    setVisibleMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  }

  function handleGoToday() {
    const now = new Date();
    setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(toDateInputValue(now));
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link to="/library" className={styles.backLink}>
            ← Back to Library
          </Link>
          <h1 className={styles.title}>Memory Calendar</h1>
          <p className={styles.subtitle}>
            Review your videos by day and see how your memories are distributed.
          </p>
        </div>

        <div className={styles.headerActions}>
          <Link to="/tags" className={styles.secondaryButton}>
            Tags
          </Link>
          <Link to="/upload" className={styles.secondaryButton}>
            Upload
          </Link>
        </div>
      </header>

      <section className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <p className={styles.summaryLabel}>This Month</p>
          <strong className={styles.summaryValue}>{totalVideos}</strong>
        </article>

        <article className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Days with Memories</p>
          <strong className={styles.summaryValue}>{summaryItems.length}</strong>
        </article>

        <article className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Selected Day</p>
          <strong className={styles.summaryValue}>
            {selectedVideos.length}
          </strong>
        </article>
      </section>

      {loading ? (
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading calendar...</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Request failed</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {!loading && !errorMessage ? (
        <section className={styles.layout}>
          <section className={styles.calendarCard}>
            <div className={styles.calendarToolbar}>
              <div>
                <p className={styles.sectionEyebrow}>Calendar View</p>
                <h2 className={styles.monthTitle}>
                  {formatMonthLabel(visibleMonth)}
                </h2>
              </div>

              <div className={styles.monthActions}>
                <button
                  type="button"
                  onClick={handlePreviousMonth}
                  className={styles.iconButton}
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={handleGoToday}
                  className={styles.secondaryButton}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className={styles.iconButton}
                >
                  →
                </button>
              </div>
            </div>

            <div className={styles.legend}>
              <span className={styles.legendTitle}>Mood Colors</span>

              <div className={styles.legendItems}>
                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_happy}`}
                  />
                  Happy
                </span>

                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_sad}`}
                  />
                  Sad
                </span>

                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_angry}`}
                  />
                  Angry
                </span>

                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_excited}`}
                  />
                  Excited
                </span>

                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_calm}`}
                  />
                  Calm
                </span>

                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendDot} ${styles.emotion_neutral}`}
                  />
                  Neutral
                </span>
              </div>
            </div>

            <div className={styles.weekHeader}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className={styles.weekDay}>
                  {day}
                </div>
              ))}
            </div>

            <div className={styles.calendarGrid}>
              {calendarCells.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
                  className={[
                    styles.dayCell,
                    cell.inCurrentMonth ? "" : styles.outsideMonth,
                    cell.isToday ? styles.todayCell : "",
                    cell.isSelected ? styles.selectedCell : "",
                    cell.count > 0 ? styles.hasVideoCell : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className={styles.dayNumber}>
                    {cell.date.getDate()}
                  </span>

                  {cell.count > 0 ? (
                    <span className={styles.dayMeta}>
                      <span
                        className={`${styles.dot} ${
                          styles[`emotion_${cell.emotion}`]
                        }`}
                      />
                      {cell.count}
                    </span>
                  ) : (
                    <span className={styles.dayMetaEmpty}>No entries</span>
                  )}
                </button>
              ))}
            </div>
          </section>

          <aside className={styles.detailPanel}>
            <div className={styles.detailHeader}>
              <p className={styles.sectionEyebrow}>Selected Day</p>
              <h2 className={styles.detailTitle}>
                {formatDayLabel(selectedDate)}
              </h2>
              <p className={styles.detailSubtitle}>
                {dayLoading
                  ? "Loading videos..."
                  : selectedVideos.length > 0
                  ? `${selectedVideos.length} video${
                      selectedVideos.length > 1 ? "s" : ""
                    } recorded`
                  : "No videos recorded on this day."}
              </p>
            </div>

            {!dayLoading && selectedVideos.length === 0 ? (
              <div className={styles.emptyPanel}>
                <p className={styles.emptyPanelTitle}>
                  No memories for this day
                </p>
                <p className={styles.emptyPanelText}>
                  Choose another date with a marker on the calendar.
                </p>
              </div>
            ) : null}

            {!dayLoading && selectedVideos.length > 0 ? (
              <div className={styles.videoList}>
                {selectedVideos.map((video) => (
                  <article key={video.id} className={styles.videoCard}>
                    <Thumbnail video={video} />

                    <div className={styles.cardHeader}>
                      <strong className={styles.videoId}>#{video.id}</strong>
                      <span
                        className={`${styles.statusBadge} ${getStatusClassName(
                          video.status
                        )}`}
                      >
                        {getStatusLabel(video.status)}
                      </span>
                    </div>

                    <div className={styles.cardBody}>
                      <p className={styles.field}>
                        <strong>Visibility:</strong> {video.visibility}
                      </p>
                      <p className={styles.field}>
                        <strong>Emotion:</strong> {video.emotion || "-"}
                      </p>
                      <p className={styles.field}>
                        <strong>Summary:</strong>{" "}
                        {video.summary || "No summary available yet."}
                      </p>
                      <p className={styles.field}>
                        <strong>User Tags:</strong> {formatTags(video.userTags)}
                      </p>
                      <p className={styles.field}>
                        <strong>AI Tags:</strong> {formatTags(video.aiTags)}
                      </p>
                      <p className={styles.field}>
                        <strong>Created At:</strong>{" "}
                        {formatFullDate(video.createdAt)}
                      </p>
                    </div>

                    <div className={styles.cardActions}>
                      <Link
                        to={`/video/${video.id}`}
                        className={styles.secondaryButton}
                      >
                        View Detail
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </aside>
        </section>
      ) : null}
    </main>
  );
}
