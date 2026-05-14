import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCommunityVideos,
  getLikes,
  likeVideo,
  unlikeVideo,
} from "../api/videos";
import { sendFriendRequest } from "../api/friends";
import SiteNav from "../components/SiteNav";
import type { VideoListItem } from "../types/video";
import styles from "./LibraryPage.module.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

const FILE_BASE_URL = API_BASE_URL.replace(/\/api$/, "");

type LikeState = {
  count: number;
  liked: boolean;
};

function getFileUrl(fileNameOrUrl?: string | null) {
  if (!fileNameOrUrl) return "";

  if (fileNameOrUrl.startsWith("http")) {
    return fileNameOrUrl;
  }

  if (fileNameOrUrl.startsWith("/files/")) {
    return `${FILE_BASE_URL}${fileNameOrUrl}`;
  }

  return `${FILE_BASE_URL}/files/${fileNameOrUrl}`;
}

function isImage(video: VideoListItem) {
  return String(video.type || "").toUpperCase() === "IMAGE";
}

function getThumbnailUrl(video: VideoListItem) {
  if (isImage(video)) {
    return getFileUrl(video.fileName);
  }

  return getFileUrl(video.thumbnailFileName || video.fileName);
}

function cleanTag(tag?: string | null) {
  if (!tag) return "";
  return String(tag).replace(/^#/, "").trim();
}

function getMemoryTitle(video: VideoListItem) {
  const aiTag = Array.isArray(video.aiTags) ? cleanTag(video.aiTags[0]) : "";
  const userTag = Array.isArray(video.userTags)
    ? cleanTag(video.userTags[0])
    : "";
  const keyword = aiTag || userTag || "memory";

  return `#${video.id} ${keyword}`;
}

function getCurrentUser() {
  const directUser = localStorage.getItem("user");

  if (directUser) {
    try {
      const parsed = JSON.parse(directUser);
      return {
        id: Number(parsed?.id || parsed?.userId || 0),
        username: String(parsed?.username || "").trim(),
      };
    } catch {
      // fallback below
    }
  }

  const authStorage = localStorage.getItem("auth-storage");
  if (authStorage) {
    try {
      const parsed = JSON.parse(authStorage);
      const user = parsed?.state?.user || parsed?.user;
      return {
        id: Number(user?.id || user?.userId || 0),
        username: String(user?.username || "").trim(),
      };
    } catch {
      // ignore
    }
  }

  return { id: 0, username: "" };
}

function getUploaderName(video: VideoListItem) {
  return (
    video.ownerUsername ||
    video.username ||
    (video.userId ? `User ${video.userId}` : "Unknown User")
  );
}

function getDisplayUploader(video: VideoListItem, currentUsername: string) {
  const uploader = getUploaderName(video);
  return currentUsername && uploader === currentUsername ? "You" : uploader;
}

function getSummaryPreview(summary?: string | null) {
  const text = String(summary || "No summary available.").trim();
  if (text.length <= 140) return text;
  return `${text.slice(0, 137)}...`;
}

export default function CommunityPage() {
  const currentUser = getCurrentUser();
  const [videos, setVideos] = useState<VideoListItem[]>([]);
  const [likes, setLikes] = useState<Record<number, LikeState>>({});
  const [requestedUserIds, setRequestedUserIds] = useState<number[]>([]);
  const [requestingUserIds, setRequestingUserIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function fetchCommunityVideos() {
      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getCommunityVideos();
        setVideos(data);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to load Explore videos";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    }

    fetchCommunityVideos();
  }, []);

  useEffect(() => {
    async function fetchLikes() {
      const entries = await Promise.all(
        videos.map(async (video) => {
          try {
            const like = await getLikes(video.id);
            return [video.id, like] as const;
          } catch {
            return [
              video.id,
              { count: video.likeCount ?? 0, liked: false },
            ] as const;
          }
        })
      );

      setLikes(Object.fromEntries(entries));
    }

    if (videos.length > 0) {
      fetchLikes();
    }
  }, [videos]);

  async function handleToggleLike(videoId: number) {
    const current = likes[videoId] ?? { count: 0, liked: false };

    try {
      const next = current.liked
        ? await unlikeVideo(videoId)
        : await likeVideo(videoId);

      setLikes((prev) => ({
        ...prev,
        [videoId]: next,
      }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update like";
      alert(message);
    }
  }

  async function handleAddFriend(receiverId?: number) {
    if (!receiverId) return;

    try {
      setRequestingUserIds((prev) => [...prev, receiverId]);
      await sendFriendRequest(receiverId);
      setRequestedUserIds((prev) =>
        prev.includes(receiverId) ? prev : [...prev, receiverId]
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to send friend request";
      alert(message);
    } finally {
      setRequestingUserIds((prev) => prev.filter((id) => id !== receiverId));
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Explore</h1>
          <p className={styles.subtitle}>
            Discover PUBLIC memories and connect with people.
          </p>
        </div>

        <div className={styles.headerActions}>
          <SiteNav />
        </div>
      </header>

      {loading ? (
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading Explore...</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Failed to load Explore</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {!loading && !errorMessage && videos.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>No public posts yet.</h2>
          <p className={styles.emptyText}>
            Change a memory visibility to PUBLIC to show it here.
          </p>
          <Link className={styles.secondaryButton} to="/library">
            Go to My Memories
          </Link>
        </section>
      ) : null}

      {!loading && !errorMessage && videos.length > 0 ? (
        <section className={styles.videoGrid}>
          {videos.map((video) => {
            const thumbnailUrl = getThumbnailUrl(video);
            const like = likes[video.id] ?? {
              count: video.likeCount ?? 0,
              liked: false,
            };
            const displayUploader = getDisplayUploader(
              video,
              currentUser.username
            );
            const summaryPreview = getSummaryPreview(video.summary);
            const isMe = Boolean(
              currentUser.id && video.userId && currentUser.id === video.userId
            );
            const requestSent = Boolean(
              video.userId && requestedUserIds.includes(video.userId)
            );
            const requesting = Boolean(
              video.userId && requestingUserIds.includes(video.userId)
            );

            return (
              <article key={video.id} className={styles.videoCard}>
                {thumbnailUrl ? (
                  <div className={styles.thumbnailWrapper}>
                    <img
                      className={styles.thumbnail}
                      src={thumbnailUrl}
                      alt={video.fileName || `Memory ${video.id}`}
                    />
                  </div>
                ) : null}

                <div className={styles.cardHeader}>
                  <strong className={styles.videoId}>
                    {getMemoryTitle(video)}
                  </strong>
                </div>

                <div className={styles.cardBody}>
                  <p className={styles.field}>
                    <strong>By:</strong> {displayUploader}
                  </p>

                  <p className={styles.field}>
                    <strong>{video.visibility || "PUBLIC"}</strong> ·{" "}
                    {new Date(video.createdAt).toLocaleString()}
                  </p>

                  <p className={styles.field}>{summaryPreview}</p>
                </div>

                <div className={styles.cardActions}>
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    onClick={() => handleToggleLike(video.id)}
                  >
                    {like.liked ? "Liked" : "Like"} · {like.count}
                  </button>

                  {!isMe && video.userId ? (
                    <button
                      className={styles.secondaryButton}
                      type="button"
                      disabled={requestSent || requesting}
                      onClick={() => handleAddFriend(video.userId)}
                    >
                      {requestSent
                        ? "Request Sent"
                        : requesting
                        ? "Sending..."
                        : "Add Friend"}
                    </button>
                  ) : null}

                  <Link
                    className={styles.secondaryButton}
                    to={`/video/${video.id}`}
                  >
                    View Detail
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </main>
  );
}
