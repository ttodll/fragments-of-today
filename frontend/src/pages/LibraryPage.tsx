import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { deleteVideo, getMyVideos } from "../api/videos";
import { useAuthStore } from "../store/authStore";
import type { VideoListItem } from "../types/video";
import styles from "./LibraryPage.module.css";

const FILE_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api"
).replace("/api", "");

type VideoStatus = "UPLOADED" | "PROCESSING" | "DONE" | "FAILED" | string;
type SortOption = "latest" | "oldest";
type DateMode = "all" | "day" | "month";

function getStatusLabel(status: VideoStatus) {
  switch (status) {
    case "UPLOADED":
      return "Uploaded";
    case "PROCESSING":
      return "Processing";
    case "DONE":
      return "Done";
    case "FAILED":
      return "Failed";
    default:
      return status;
  }
}

function getStatusClassName(status: VideoStatus) {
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

function matchesKeyword(video: VideoListItem, keyword: string) {
  if (!keyword.trim()) return true;

  const target = [
    String(video.id),
    video.summary ?? "",
    video.emotion ?? "",
    video.visibility ?? "",
    ...(video.userTags ?? []),
    ...(video.aiTags ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return target.includes(keyword.trim().toLowerCase());
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${year}-${month}`;
}

function matchesDate(
  createdAt: string,
  dateMode: DateMode,
  selectedDate: string,
  selectedMonth: string
) {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return false;

  const videoDay = toDateInputValue(date);
  const videoMonth = toMonthInputValue(date);

  if (dateMode === "day") {
    if (!selectedDate) return true;
    return videoDay === selectedDate;
  }

  if (dateMode === "month") {
    if (!selectedMonth) return true;
    return videoMonth === selectedMonth;
  }

  return true;
}

function buildThumbnailUrl(fileName?: string) {
  if (!fileName) return "";

  const dotIndex = fileName.lastIndexOf(".");
  const baseName = dotIndex >= 0 ? fileName.slice(0, dotIndex) : fileName;
  return `${FILE_BASE_URL}/files/${baseName}.jpg`;
}

function buildFileUrl(fileName?: string) {
  if (!fileName) return "";
  return `${FILE_BASE_URL}/files/${fileName}`;
}

function getMediaType(video: VideoListItem): "IMAGE" | "VIDEO" {
  if (video.type === "IMAGE" || video.type === "VIDEO") {
    return video.type;
  }

  const fileName = (video.fileName ?? "").toLowerCase();
  if (
    fileName.endsWith(".jpg") ||
    fileName.endsWith(".jpeg") ||
    fileName.endsWith(".png") ||
    fileName.endsWith(".webp") ||
    fileName.endsWith(".gif") ||
    fileName.endsWith(".heic") ||
    fileName.endsWith(".heif")
  ) {
    return "IMAGE";
  }

  return "VIDEO";
}

function Thumbnail({ video }: { video: VideoListItem }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!video.fileName) {
    return null;
  }

  const mediaType = getMediaType(video);
  const fileUrl = buildFileUrl(video.fileName);

  if (mediaType === "IMAGE") {
    return (
      <div className={styles.thumbnailWrapper}>
        <img
          src={fileUrl}
          alt={`Image ${video.id}`}
          className={styles.thumbnail}
        />
      </div>
    );
  }

  const thumbnailUrl = buildThumbnailUrl(video.fileName);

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
          src={fileUrl}
          className={styles.thumbnail}
          muted
          preload="metadata"
        />
      )}
    </div>
  );
}

export default function LibraryPage() {
  const navigate = useNavigate();
  const { user, clearSession } = useAuthStore();

  const today = new Date();

  const [videos, setVideos] = useState<VideoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [deletingVideoId, setDeletingVideoId] = useState<number | null>(null);

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<VideoStatus | "ALL">("ALL");
  const [emotionFilter, setEmotionFilter] = useState<string>("ALL");
  const [sortOption, setSortOption] = useState<SortOption>("latest");

  const [dateMode, setDateMode] = useState<DateMode>("all");
  const [selectedDate, setSelectedDate] = useState(toDateInputValue(today));
  const [selectedMonth, setSelectedMonth] = useState(toMonthInputValue(today));

  useEffect(() => {
    async function fetchVideos() {
      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getMyVideos();
        setVideos(data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load videos.";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    }

    fetchVideos();
  }, []);

  function handleLogout() {
    clearSession();
    navigate("/", { replace: true });
  }

  async function handleDelete(videoId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this video?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingVideoId(videoId);
      setErrorMessage("");
      setSuccessMessage("");

      await deleteVideo(videoId);

      setVideos((prev) => prev.filter((video) => video.id !== videoId));
      setSuccessMessage(`Video #${videoId} was deleted.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete video.";
      setErrorMessage(message);
    } finally {
      setDeletingVideoId(null);
    }
  }

  const counts = useMemo(() => {
    return videos.reduce(
      (acc, video) => {
        if (video.status === "DONE") acc.done += 1;
        else if (video.status === "PROCESSING") acc.processing += 1;
        else if (video.status === "FAILED") acc.failed += 1;
        else acc.other += 1;
        return acc;
      },
      { done: 0, processing: 0, failed: 0, other: 0 }
    );
  }, [videos]);

  const emotionOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        videos
          .map((video) => video.emotion?.trim())
          .filter((value): value is string => Boolean(value))
      )
    );

    return values.sort((a, b) => a.localeCompare(b));
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const result = videos.filter((video) => {
      const matchesStatus =
        statusFilter === "ALL" ? true : video.status === statusFilter;

      const matchesEmotion =
        emotionFilter === "ALL"
          ? true
          : (video.emotion ?? "") === emotionFilter;

      const matchesText = matchesKeyword(video, keyword);

      const matchesSelectedDate = matchesDate(
        video.createdAt,
        dateMode,
        selectedDate,
        selectedMonth
      );

      return (
        matchesStatus && matchesEmotion && matchesText && matchesSelectedDate
      );
    });

    result.sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();

      if (sortOption === "oldest") {
        return timeA - timeB;
      }

      return timeB - timeA;
    });

    return result;
  }, [
    videos,
    statusFilter,
    emotionFilter,
    keyword,
    sortOption,
    dateMode,
    selectedDate,
    selectedMonth,
  ]);

  const groupedByDay = useMemo(() => {
    const map = new Map<string, VideoListItem[]>();

    filteredVideos.forEach((video) => {
      const date = new Date(video.createdAt);
      if (Number.isNaN(date.getTime())) return;

      const key = toDateInputValue(date);
      const current = map.get(key) ?? [];
      current.push(video);
      map.set(key, current);
    });

    return Array.from(map.entries()).sort((a, b) => {
      if (sortOption === "oldest") {
        return a[0].localeCompare(b[0]);
      }
      return b[0].localeCompare(a[0]);
    });
  }, [filteredVideos, sortOption]);

  function handleResetFilters() {
    setKeyword("");
    setStatusFilter("ALL");
    setEmotionFilter("ALL");
    setSortOption("latest");
    setDateMode("all");
    setSelectedDate(toDateInputValue(today));
    setSelectedMonth(toMonthInputValue(today));
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>My Library</h1>
          <p className={styles.subtitle}>
            {user ? `Signed in as ${user.username}` : ""}
          </p>
        </div>

        <div className={styles.headerActions}>
          <Link to="/upload" className={styles.secondaryButton}>
            Upload
          </Link>
          <Link to="/community" className={styles.secondaryButton}>
            Community
          </Link>
          <Link to="/friends-feed" className={styles.secondaryButton}>
            Friends Feed
          </Link>
          <Link to="/search" className={styles.secondaryButton}>
            Search
          </Link>
          <Link to="/calendar" className={styles.secondaryButton}>
            Calendar
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={styles.secondaryButton}
          >
            Logout
          </button>
        </div>
      </header>

      <section className={styles.statsGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Total</p>
          <strong className={styles.statValue}>{videos.length}</strong>
        </div>

        <div className={styles.statCard}>
          <p className={styles.statLabel}>Done</p>
          <strong className={styles.statValue}>{counts.done}</strong>
        </div>

        <div className={styles.statCard}>
          <p className={styles.statLabel}>Processing</p>
          <strong className={styles.statValue}>{counts.processing}</strong>
        </div>

        <div className={styles.statCard}>
          <p className={styles.statLabel}>Failed</p>
          <strong className={styles.statValue}>{counts.failed}</strong>
        </div>
      </section>

      <section className={styles.filterCard}>
        <div className={styles.filterGrid}>
          <div className={styles.filterItem}>
            <label htmlFor="keyword" className={styles.filterLabel}>
              Keyword
            </label>
            <input
              id="keyword"
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="summary, tags, id..."
              className={styles.filterInput}
            />
          </div>

          <div className={styles.filterItem}>
            <label htmlFor="statusFilter" className={styles.filterLabel}>
              Status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as VideoStatus | "ALL")
              }
              className={styles.filterSelect}
            >
              <option value="ALL">ALL</option>
              <option value="UPLOADED">UPLOADED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="DONE">DONE</option>
              <option value="FAILED">FAILED</option>
            </select>
          </div>

          <div className={styles.filterItem}>
            <label htmlFor="emotionFilter" className={styles.filterLabel}>
              Emotion
            </label>
            <select
              id="emotionFilter"
              value={emotionFilter}
              onChange={(event) => setEmotionFilter(event.target.value)}
              className={styles.filterSelect}
            >
              <option value="ALL">ALL</option>
              {emotionOptions.map((emotion) => (
                <option key={emotion} value={emotion}>
                  {emotion}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterItem}>
            <label htmlFor="sortOption" className={styles.filterLabel}>
              Sort
            </label>
            <select
              id="sortOption"
              value={sortOption}
              onChange={(event) =>
                setSortOption(event.target.value as SortOption)
              }
              className={styles.filterSelect}
            >
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <div className={styles.calendarSection}>
          <div className={styles.filterItem}>
            <label htmlFor="dateMode" className={styles.filterLabel}>
              Date Mode
            </label>
            <select
              id="dateMode"
              value={dateMode}
              onChange={(event) => setDateMode(event.target.value as DateMode)}
              className={styles.filterSelect}
            >
              <option value="all">All dates</option>
              <option value="day">Specific day</option>
              <option value="month">Specific month</option>
            </select>
          </div>

          {dateMode === "day" ? (
            <div className={styles.filterItem}>
              <label htmlFor="selectedDate" className={styles.filterLabel}>
                Selected Day
              </label>
              <input
                id="selectedDate"
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className={styles.filterInput}
              />
            </div>
          ) : null}

          {dateMode === "month" ? (
            <div className={styles.filterItem}>
              <label htmlFor="selectedMonth" className={styles.filterLabel}>
                Selected Month
              </label>
              <input
                id="selectedMonth"
                type="month"
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className={styles.filterInput}
              />
            </div>
          ) : null}
        </div>

        <div className={styles.filterActions}>
          <p className={styles.resultText}>
            Showing {filteredVideos.length} of {videos.length} videos
          </p>

          <button
            type="button"
            onClick={handleResetFilters}
            className={styles.secondaryButton}
          >
            Reset
          </button>
        </div>
      </section>

      {loading ? (
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading videos...</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Request failed</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {successMessage ? (
        <section className={styles.successCard}>
          <p className={styles.successText}>{successMessage}</p>
        </section>
      ) : null}

      {!loading && !errorMessage && videos.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>No videos yet</h2>
          <p className={styles.emptyText}>
            Upload your first video to start building your diary library.
          </p>
          <Link to="/upload" className={styles.secondaryButton}>
            Go to Upload
          </Link>
        </section>
      ) : null}

      {!loading && videos.length > 0 && filteredVideos.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>No matching videos</h2>
          <p className={styles.emptyText}>
            Try changing your keyword, status, emotion, or date filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className={styles.secondaryButton}
          >
            Reset Filters
          </button>
        </section>
      ) : null}

      {!loading && filteredVideos.length > 0 ? (
        <section className={styles.daySectionList}>
          {groupedByDay.map(([day, dayVideos]) => (
            <section key={day} className={styles.daySection}>
              <div className={styles.dayHeader}>
                <h2 className={styles.dayTitle}>{day}</h2>
                <p className={styles.dayCount}>{dayVideos.length} videos</p>
              </div>

              <div className={styles.videoGrid}>
                {dayVideos.map((video, index) => (
                  <article key={video.id} className={styles.videoCard}>
                    <Thumbnail video={video} />

                    <div className={styles.cardHeader}>
                      <strong className={styles.videoId}>#{index + 1}</strong>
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
                        {formatDate(video.createdAt)}
                      </p>
                    </div>

                    {video.status === "PROCESSING" ? (
                      <div className={styles.processingNotice}>
                        This video is still being processed. Summary, tags, and
                        segments may update soon.
                      </div>
                    ) : null}

                    {video.status === "FAILED" ? (
                      <div className={styles.failedNotice}>
                        Processing failed for this video. Re-upload the file or
                        check the backend logs.
                      </div>
                    ) : null}

                    <div className={styles.cardActions}>
                      <Link
                        to={`/video/${video.id}`}
                        className={styles.secondaryButton}
                      >
                        View Detail
                      </Link>

                      <button
                        type="button"
                        className={styles.deleteButton}
                        onClick={() => handleDelete(video.id)}
                        disabled={deletingVideoId === video.id}
                      >
                        {deletingVideoId === video.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </section>
      ) : null}
    </main>
  );
}
