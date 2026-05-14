import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getMyTags, getVideosByTag, type TagItem } from "../api/tags";
import type { VideoListItem } from "../types/video";
import styles from "./TagPage.module.css";

const FILE_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api"
).replace("/api", "");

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

export default function TagPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTag = searchParams.get("tag") ?? "";

  const [tags, setTags] = useState<TagItem[]>([]);
  const [videos, setVideos] = useState<VideoListItem[]>([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const [videosLoading, setVideosLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function fetchTags() {
      try {
        setTagsLoading(true);
        setErrorMessage("");
        const data = await getMyTags();
        setTags(data);

        if (!selectedTag && data.length > 0) {
          setSearchParams({ tag: data[0].tag }, { replace: true });
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load tags.";
        setErrorMessage(message);
      } finally {
        setTagsLoading(false);
      }
    }

    void fetchTags();
  }, [selectedTag, setSearchParams]);

  useEffect(() => {
    async function fetchVideos() {
      if (!selectedTag) {
        setVideos([]);
        return;
      }

      try {
        setVideosLoading(true);
        setErrorMessage("");
        const data = await getVideosByTag(selectedTag);
        setVideos(data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load videos.";
        setErrorMessage(message);
      } finally {
        setVideosLoading(false);
      }
    }

    void fetchVideos();
  }, [selectedTag]);

  const aiTags = useMemo(
    () => tags.filter((item) => item.type === "AI"),
    [tags]
  );

  const userTags = useMemo(
    () => tags.filter((item) => item.type === "USER"),
    [tags]
  );

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link to="/library" className={styles.backLink}>
            ← Back to Library
          </Link>
          <h1 className={styles.title}>Tags</h1>
          <p className={styles.subtitle}>
            Browse your memories by AI tags and user tags.
          </p>
        </div>

        <div className={styles.headerActions}>
          <Link to="/calendar" className={styles.secondaryButton}>
            Calendar
          </Link>
          <Link to="/search" className={styles.secondaryButton}>
            Search
          </Link>
        </div>
      </header>

      {tagsLoading ? (
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading tags...</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Request failed</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {!tagsLoading && !errorMessage ? (
        <section className={styles.layout}>
          <aside className={styles.sidebar}>
            <section className={styles.tagSection}>
              <div className={styles.sectionHeader}>
                <p className={styles.sectionEyebrow}>AI Tags</p>
                <h2 className={styles.sectionTitle}>{aiTags.length}</h2>
              </div>

              <div className={styles.tagList}>
                {aiTags.length === 0 ? (
                  <p className={styles.emptyText}>No AI tags yet.</p>
                ) : (
                  aiTags.map((item) => (
                    <button
                      key={`AI-${item.tag}`}
                      type="button"
                      onClick={() => setSearchParams({ tag: item.tag })}
                      className={[
                        styles.tagButton,
                        selectedTag === item.tag ? styles.tagButtonActive : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className={styles.tagName}>{item.tag}</span>
                      <span className={styles.tagCount}>{item.count}</span>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className={styles.tagSection}>
              <div className={styles.sectionHeader}>
                <p className={styles.sectionEyebrow}>User Tags</p>
                <h2 className={styles.sectionTitle}>{userTags.length}</h2>
              </div>

              <div className={styles.tagList}>
                {userTags.length === 0 ? (
                  <p className={styles.emptyText}>No user tags yet.</p>
                ) : (
                  userTags.map((item) => (
                    <button
                      key={`USER-${item.tag}`}
                      type="button"
                      onClick={() => setSearchParams({ tag: item.tag })}
                      className={[
                        styles.tagButton,
                        selectedTag === item.tag ? styles.tagButtonActive : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className={styles.tagName}>{item.tag}</span>
                      <span className={styles.tagCount}>{item.count}</span>
                    </button>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section className={styles.content}>
            <div className={styles.contentHeader}>
              <div>
                <p className={styles.sectionEyebrow}>Selected Tag</p>
                <h2 className={styles.contentTitle}>
                  {selectedTag || "No tag selected"}
                </h2>
                <p className={styles.contentSubtitle}>
                  {selectedTag
                    ? `${videos.length} video${videos.length === 1 ? "" : "s"}`
                    : "Choose a tag from the left."}
                </p>
              </div>
            </div>

            {videosLoading ? (
              <div className={styles.infoCard}>
                <p className={styles.infoText}>Loading videos...</p>
              </div>
            ) : null}

            {!videosLoading && selectedTag && videos.length === 0 ? (
              <div className={styles.emptyPanel}>
                <p className={styles.emptyPanelTitle}>No videos for this tag</p>
                <p className={styles.emptyPanelText}>
                  Try another tag from the list.
                </p>
              </div>
            ) : null}

            {!videosLoading && videos.length > 0 ? (
              <div className={styles.videoList}>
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
          </section>
        </section>
      ) : null}
    </main>
  );
}
