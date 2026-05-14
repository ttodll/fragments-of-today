import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { searchVideos } from "../api/search";
import type { VideoListItem } from "../types/video";
import styles from "./SearchPage.module.css";
import SiteNav from "../components/SiteNav";

const FILE_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api"
).replace("/api", "");

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatTags(tags?: string[]) {
  return tags?.length ? tags.join(", ") : "-";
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
    return null;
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

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [date, setDate] = useState(searchParams.get("date") ?? "");
  const [emotion, setEmotion] = useState(searchParams.get("emotion") ?? "");
  const [videos, setVideos] = useState<VideoListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [searched, setSearched] = useState(false);

  async function runSearch(params: {
    q?: string;
    date?: string;
    emotion?: string;
  }) {
    try {
      setLoading(true);
      setErrorMessage("");

      const data = await searchVideos({
        q: params.q || undefined,
        date: params.date || undefined,
        emotion: params.emotion || undefined,
      });

      setVideos(data);
      setSearched(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Search failed";
      setErrorMessage(message);
      setVideos([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const nextQ = searchParams.get("q") ?? "";
    const nextDate = searchParams.get("date") ?? "";
    const nextEmotion = searchParams.get("emotion") ?? "";

    setQ(nextQ);
    setDate(nextDate);
    setEmotion(nextEmotion);

    if (!nextQ.trim() && !nextDate && !nextEmotion) {
      setVideos([]);
      setSearched(false);
      setErrorMessage("");
      return;
    }

    void runSearch({
      q: nextQ.trim() || undefined,
      date: nextDate || undefined,
      emotion: nextEmotion || undefined,
    });
  }, [searchParams]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextParams = new URLSearchParams();

    if (q.trim()) {
      nextParams.set("q", q.trim());
    }

    if (date) {
      nextParams.set("date", date);
    }

    if (emotion.trim()) {
      nextParams.set("emotion", emotion.trim());
    }

    setSearchParams(nextParams);
  }

  function handleReset() {
    setQ("");
    setDate("");
    setEmotion("");
    setVideos([]);
    setErrorMessage("");
    setSearched(false);
    setSearchParams(new URLSearchParams());
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <Link to="/library" className={styles.backLink}>
              ← Back to Library
            </Link>
            <h1 className={styles.title}>Search Memories</h1>
            <p className={styles.subtitle}>
              Search videos by keyword, date, or emotion.
            </p>
          </div>

          <div className={styles.headerActions}>
            <SiteNav />
          </div>
        </div>
      </header>

      <section className={styles.searchCard}>
        <div className={styles.cardIntro}>
          <p className={styles.eyebrow}>Memory Search</p>
          <h2 className={styles.sectionTitle}>
            Find moments by feeling or date
          </h2>
          <p className={styles.sectionText}>
            Use one or more filters to narrow down your video diary.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.filterItem}>
              <label htmlFor="keyword" className={styles.label}>
                Keyword
              </label>
              <input
                id="keyword"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="happy, campus, spring"
                className={styles.input}
              />
            </div>

            <div className={styles.filterItem}>
              <label htmlFor="date" className={styles.label}>
                Date
              </label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.filterItem}>
              <label htmlFor="emotion" className={styles.label}>
                Emotion
              </label>
              <input
                id="emotion"
                type="text"
                value={emotion}
                onChange={(e) => setEmotion(e.target.value)}
                placeholder="happy, sad, frustrated"
                className={styles.input}
              />
            </div>

            <div className={styles.actions}>
              <button
                type="submit"
                disabled={loading}
                className={styles.primaryButton}
              >
                {loading ? "Searching..." : "Search"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className={styles.secondaryButton}
              >
                Reset
              </button>
            </div>
          </div>
        </form>
      </section>

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Search failed</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {!loading && searched && videos.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>No matching videos</h2>
          <p className={styles.emptyText}>
            Try another keyword, date, or emotion.
          </p>
        </section>
      ) : null}

      {videos.length > 0 ? (
        <>
          <section className={styles.resultHeader}>
            <div>
              <p className={styles.eyebrow}>Search Results</p>
              <h2 className={styles.sectionTitle}>
                Found {videos.length} videos
              </h2>
            </div>
          </section>

          <section className={styles.resultGrid}>
            {videos.map((video) => (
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
                    <strong>Created At:</strong> {formatDate(video.createdAt)}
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
          </section>
        </>
      ) : null}
    </main>
  );
}
