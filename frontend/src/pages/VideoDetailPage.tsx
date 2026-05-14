import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createComment,
  deleteComment,
  deleteVideo,
  getComments,
  getLikes,
  getVideoDetail,
  likeVideo,
  unlikeVideo,
  updateComment,
  updateVideoMeta,
} from "../api/videos";
import type { VideoComment, VideoDetail } from "../types/video";
import styles from "./VideoDetailPage.module.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

type Visibility = "PRIVATE" | "FRIENDS" | "PUBLIC";
type LikeState = { count: number; liked: boolean };

function buildFileUrl(fileName?: string | null) {
  if (!fileName) return null;
  return `${API_BASE_URL.replace("/api", "")}/files/${fileName}`;
}

function getMediaType(video: VideoDetail | null): "IMAGE" | "VIDEO" {
  if (!video) return "VIDEO";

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

function getStatusClassName(status?: string) {
  if (status === "DONE") return styles.statusDone;
  if (status === "FAILED") return styles.statusFailed;
  if (status === "PROCESSING") return styles.statusProcessing;
  return styles.statusDefault;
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

export default function VideoDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [video, setVideo] = useState<VideoDetail | null>(null);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [likeState, setLikeState] = useState<LikeState>({
    count: 0,
    liked: false,
  });
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [liking, setLiking] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [replyInputs, setReplyInputs] = useState<Record<number, string>>({});
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentInput, setEditingCommentInput] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(
    null
  );
  const [showMetadata, setShowMetadata] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  const [editVisibility, setEditVisibility] = useState<Visibility>("PRIVATE");
  const [editUserTagsInput, setEditUserTagsInput] = useState("");

  useEffect(() => {
    async function fetchVideoDetail() {
      if (!id) {
        setErrorMessage("Video id is required.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        setSuccessMessage("");

        const videoId = Number(id);
        const [data, likes, commentList] = await Promise.all([
          getVideoDetail(videoId),
          getLikes(videoId),
          getComments(videoId),
        ]);

        setVideo(data);
        setLikeState(likes);
        setComments(commentList);
        setEditVisibility((data.visibility as Visibility) ?? "PRIVATE");
        setEditUserTagsInput((data.userTags ?? []).join(", "));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to load video detail.";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    }

    fetchVideoDetail();
  }, [id]);

  async function refreshComments(videoId: number) {
    setCommentsLoading(true);
    try {
      const data = await getComments(videoId);
      setComments(data);
    } finally {
      setCommentsLoading(false);
    }
  }

  async function handleToggleLike() {
    if (!video || liking) return;

    try {
      setLiking(true);
      setErrorMessage("");
      const next = likeState.liked
        ? await unlikeVideo(video.id)
        : await likeVideo(video.id);
      setLikeState(next);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update like.";
      setErrorMessage(message);
    } finally {
      setLiking(false);
    }
  }

  async function handleDelete() {
    if (!video) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete video #${video.id}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeleting(true);
      setErrorMessage("");
      setSuccessMessage("");
      await deleteVideo(video.id);
      navigate("/library", { replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete video.";
      setErrorMessage(message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleSaveMeta(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!video) return;

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const userTags = editUserTagsInput
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const updated = await updateVideoMeta({
        id: video.id,
        visibility: editVisibility,
        userTags,
      });

      setVideo(updated);
      setEditVisibility((updated.visibility as Visibility) ?? "PRIVATE");
      setEditUserTagsInput((updated.userTags ?? []).join(", "));
      setEditing(false);
      setSuccessMessage("Video metadata updated.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update video.";
      setErrorMessage(message);
    } finally {
      setSaving(false);
    }
  }

  function handleCancelEdit() {
    if (!video) return;
    setEditing(false);
    setEditVisibility((video.visibility as Visibility) ?? "PRIVATE");
    setEditUserTagsInput((video.userTags ?? []).join(", "));
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function handleCreateComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!video || !commentInput.trim()) return;

    try {
      setCommentSubmitting(true);
      setErrorMessage("");
      const updated = await createComment({
        videoId: video.id,
        content: commentInput,
      });
      setComments(updated);
      setCommentInput("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create comment.";
      setErrorMessage(message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleCreateReply(parentId: number) {
    if (!video) return;
    const content = (replyInputs[parentId] ?? "").trim();
    if (!content) return;

    try {
      setCommentSubmitting(true);
      setErrorMessage("");
      const updated = await createComment({
        videoId: video.id,
        parentId,
        content,
      });
      setComments(updated);
      setReplyInputs((prev) => ({ ...prev, [parentId]: "" }));
      setReplyingTo(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create reply.";
      setErrorMessage(message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleUpdateComment(commentId: number) {
    if (!video || !editingCommentInput.trim()) return;

    try {
      setCommentSubmitting(true);
      setErrorMessage("");
      const updated = await updateComment({
        videoId: video.id,
        commentId,
        content: editingCommentInput,
      });
      setComments(updated);
      setEditingCommentId(null);
      setEditingCommentInput("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update comment.";
      setErrorMessage(message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!video) return;
    const confirmed = window.confirm("Delete this comment?");
    if (!confirmed) return;

    try {
      setCommentSubmitting(true);
      setErrorMessage("");
      const updated = await deleteComment({ videoId: video.id, commentId });
      setComments(updated);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete comment.";
      setErrorMessage(message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  function handleTagClick(tag: string) {
    const trimmed = tag.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function renderTagList(tags?: string[]) {
    if (!tags?.length) {
      return <span>-</span>;
    }

    return (
      <span>
        {tags.map((tag, index) => (
          <button
            key={`${tag}-${index}`}
            type="button"
            onClick={() => handleTagClick(tag)}
            className={styles.tag}
          >
            #{tag}
          </button>
        ))}
      </span>
    );
  }

  function renderComment(comment: VideoComment, isReply = false) {
    const isEditingThis = editingCommentId === comment.id;

    return (
      <article
        key={comment.id}
        className={isReply ? styles.replyCard : styles.commentCard}
      >
        <div className={styles.commentHeader}>
          <div>
            <strong>{comment.username || `User ${comment.userId}`}</strong>
            <p className={styles.commentDate}>
              {formatDate(comment.createdAt)}
            </p>
          </div>
          <div className={styles.commentActions}>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => {
                setEditingCommentId(comment.id);
                setEditingCommentInput(comment.content);
              }}
            >
              Edit
            </button>
            <button
              type="button"
              className={styles.deleteButton}
              onClick={() => handleDeleteComment(comment.id)}
              disabled={commentSubmitting}
            >
              Delete
            </button>
          </div>
        </div>

        {isEditingThis ? (
          <div className={styles.commentEditBox}>
            <textarea
              className={styles.formControl}
              value={editingCommentInput}
              onChange={(event) => setEditingCommentInput(event.target.value)}
              rows={3}
            />
            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => handleUpdateComment(comment.id)}
                disabled={commentSubmitting}
              >
                Save
              </button>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setEditingCommentId(null);
                  setEditingCommentInput("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className={styles.commentContent}>{comment.content}</p>
        )}

        {!isReply ? (
          <div className={styles.replyArea}>
            {replyingTo === comment.id ? (
              <div className={styles.replyForm}>
                <textarea
                  className={styles.formControl}
                  value={replyInputs[comment.id] ?? ""}
                  onChange={(event) =>
                    setReplyInputs((prev) => ({
                      ...prev,
                      [comment.id]: event.target.value,
                    }))
                  }
                  placeholder="Write a reply..."
                  rows={2}
                />
                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => handleCreateReply(comment.id)}
                    disabled={commentSubmitting}
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    className={styles.ghostButton}
                    onClick={() => setReplyingTo(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => setReplyingTo(comment.id)}
              >
                Reply
              </button>
            )}
          </div>
        ) : null}

        {!isReply && comment.replies?.length ? (
          <div className={styles.replyList}>
            {comment.replies.map((reply) => renderComment(reply, true))}
          </div>
        ) : null}
      </article>
    );
  }

  const videoUrl = useMemo(
    () => buildFileUrl(video?.fileName),
    [video?.fileName]
  );
  const subtitleUrl = useMemo(
    () => buildFileUrl(video?.subtitleFileName),
    [video?.subtitleFileName]
  );
  const mediaType = useMemo(() => getMediaType(video), [video]);

  function handleSeekToSegment(startSec: number) {
    if (!videoRef.current) return;
    videoRef.current.currentTime = startSec;
    void videoRef.current.play();
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading video detail...</p>
        </section>
      </main>
    );
  }

  if (errorMessage && !video) {
    return (
      <main className={styles.page}>
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Failed to load video detail</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className={styles.backLink}
        >
          ← Back
        </button>
      </main>
    );
  }

  if (!video) {
    return (
      <main className={styles.page}>
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Video not found.</p>
        </section>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className={styles.backLink}
        >
          ← Back
        </button>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <Link to="/library" className={styles.backLink}>
              ← Back to Library
            </Link>
            <h1 className={styles.title}>
              {mediaType === "IMAGE" ? "Photo Detail" : "Video Detail"}
            </h1>
            <p className={styles.metaLine}>
              {mediaType === "IMAGE"
                ? "Review this photo memory."
                : "Review this memory and its AI analysis."}
            </p>
          </div>

          <div className={styles.headerActions}>
            <Link to="/library" className={styles.secondaryButton}>
              Library
            </Link>
            <Link to="/community" className={styles.secondaryButton}>
              Community
            </Link>
            <Link to="/friends-feed" className={styles.secondaryButton}>
              Friends Feed
            </Link>
            <Link to="/upload" className={styles.secondaryButton}>
              Upload
            </Link>
          </div>
        </div>

        <div className={styles.headerRow}>
          <div className={styles.statusRow}>
            <span
              className={`${styles.statusBadge} ${getStatusClassName(
                video.status
              )}`}
            >
              {video.status}
            </span>
            <p className={styles.idLine}>
              <strong>ID:</strong> {video.id}
            </p>
          </div>

          <div className={styles.topButtonGroup}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleToggleLike}
              disabled={liking}
            >
              {likeState.liked ? "Liked" : "Like"} · {likeState.count}
            </button>

            {!editing ? (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => {
                  setEditing(true);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
              >
                Edit
              </button>
            ) : null}

            <button
              type="button"
              className={styles.deleteButton}
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </header>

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

      {editing ? (
        <section className={styles.card}>
          <h2 className={styles.sectionTitle}>Edit Metadata</h2>

          <form onSubmit={handleSaveMeta} className={styles.editForm}>
            <div className={styles.formField}>
              <label htmlFor="visibility" className={styles.formLabel}>
                Visibility
              </label>
              <select
                id="visibility"
                value={editVisibility}
                onChange={(event) =>
                  setEditVisibility(event.target.value as Visibility)
                }
                className={styles.formControl}
              >
                <option value="PRIVATE">PRIVATE</option>
                <option value="FRIENDS">FRIENDS</option>
                <option value="PUBLIC">PUBLIC</option>
              </select>
            </div>

            <div className={styles.formField}>
              <label htmlFor="userTags" className={styles.formLabel}>
                User Tags
              </label>
              <input
                id="userTags"
                type="text"
                value={editUserTagsInput}
                onChange={(event) => setEditUserTagsInput(event.target.value)}
                placeholder="cat, spring, campus"
                className={styles.formControl}
              />
              <p className={styles.helpText}>Enter tags separated by commas.</p>
            </div>

            <div className={styles.formActions}>
              <button
                type="submit"
                className={styles.secondaryButton}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </button>

              <button
                type="button"
                className={styles.ghostButton}
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {mediaType !== "IMAGE" && video.status === "PROCESSING" ? (
        <section className={styles.processingNotice}>
          This video is still being processed. Some fields may remain empty
          until analysis is completed.
        </section>
      ) : null}

      {mediaType !== "IMAGE" && video.status === "FAILED" ? (
        <section className={styles.failedNotice}>
          Video processing failed. Check backend logs or try re-uploading the
          file.
        </section>
      ) : null}

      <section className={styles.mediaLayout}>
        <div className={styles.mediaColumn}>
          <section className={styles.playerSection}>
            {videoUrl ? (
              mediaType === "IMAGE" ? (
                <img
                  src={videoUrl}
                  alt={video.fileName || "image"}
                  className={styles.videoPlayer}
                />
              ) : (
                <video ref={videoRef} controls className={styles.videoPlayer}>
                  <source src={videoUrl} />
                  {subtitleUrl ? (
                    <track
                      src={subtitleUrl}
                      kind="subtitles"
                      srcLang="en"
                      label="Subtitle"
                      default
                    />
                  ) : null}
                  Your browser does not support the video tag.
                </video>
              )
            ) : (
              <section className={styles.infoCard}>
                <p className={styles.infoText}>Video file is not available.</p>
              </section>
            )}
          </section>
        </div>

        {mediaType !== "IMAGE" ? (
          <aside className={styles.segmentPanel}>
            <div className={styles.segmentPanelHeader}>
              <h2 className={styles.sectionTitle}>Segments</h2>
              <span className={styles.segmentCount}>
                {video.segments?.length ?? 0}
              </span>
            </div>

            {!video.segments?.length ? (
              <p className={styles.emptyText}>No segments yet.</p>
            ) : (
              <div className={styles.segmentListPanel}>
                {video.segments.map((segment, index) => (
                  <button
                    key={
                      segment.id ??
                      `${segment.startSec}-${segment.endSec}-${index}`
                    }
                    type="button"
                    onClick={() => {
                      setActiveSegmentIndex(index);
                      handleSeekToSegment(segment.startSec);
                    }}
                    className={`${styles.segmentCard} ${
                      activeSegmentIndex === index ? styles.activeSegment : ""
                    }`}
                  >
                    <span className={styles.segmentTime}>
                      {segment.startSec}s - {segment.endSec}s
                    </span>
                    <span className={styles.segmentText}>
                      {segment.text || "-"}
                    </span>
                    <span className={styles.segmentEmotion}>
                      Emotion: {segment.emotion || "-"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </aside>
        ) : null}
      </section>

      <section className={styles.topGrid}>
        <article className={styles.card}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Metadata</h2>
            <button
              type="button"
              className={styles.toggleButton}
              onClick={() => setShowMetadata((prev) => !prev)}
            >
              {showMetadata ? "Hide" : "Show"}
            </button>
          </div>

          {showMetadata ? (
            <div className={styles.metadataGrid}>
              <p>
                <strong>Status:</strong> {video.status}
              </p>
              <p>
                <strong>Visibility:</strong> {video.visibility}
              </p>
              <p>
                <strong>Emotion:</strong> {video.emotion || "-"}
              </p>
              <p>
                <strong>Created At:</strong> {formatDate(video.createdAt)}
              </p>
              <p>
                <strong>File Name:</strong> {video.fileName || "-"}
              </p>
              {mediaType !== "IMAGE" ? (
                <p>
                  <strong>Subtitle File:</strong>{" "}
                  {video.subtitleFileName || "-"}
                </p>
              ) : null}
            </div>
          ) : (
            <p className={styles.compactInfo}>
              {video.visibility} · {video.emotion || "neutral"} ·{" "}
              {formatDate(video.createdAt)}
            </p>
          )}
        </article>

        <article className={styles.card}>
          <h2 className={styles.sectionTitle}>Tags</h2>
          <p>
            <strong>AI Tags:</strong> {renderTagList(video.aiTags)}
          </p>
          <p>
            <strong>User Tags:</strong> {renderTagList(video.userTags)}
          </p>
        </article>
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Summary</h2>
        <p className={styles.preWrap}>
          {video.summary || "No summary available yet."}
        </p>
      </section>

      {mediaType !== "IMAGE" ? (
        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Transcript</h2>
            <button
              type="button"
              className={styles.toggleButton}
              onClick={() => setShowTranscript((prev) => !prev)}
            >
              {showTranscript ? "Hide" : "Show"}
            </button>
          </div>

          {showTranscript ? (
            <p className={styles.preWrap}>
              {video.transcript || "No transcript available yet."}
            </p>
          ) : (
            <p className={styles.compactInfo}>
              Full transcript is hidden to keep the page focused.
            </p>
          )}
        </section>
      ) : null}

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Comments</h2>

        <form onSubmit={handleCreateComment} className={styles.commentForm}>
          <textarea
            className={styles.formControl}
            value={commentInput}
            onChange={(event) => setCommentInput(event.target.value)}
            placeholder="Write a comment..."
            rows={3}
          />
          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.secondaryButton}
              disabled={commentSubmitting || !commentInput.trim()}
            >
              Post Comment
            </button>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => video && refreshComments(video.id)}
              disabled={commentsLoading}
            >
              Refresh
            </button>
          </div>
        </form>

        {commentsLoading ? (
          <p className={styles.emptyText}>Loading comments...</p>
        ) : null}

        {!comments.length ? (
          <p className={styles.emptyText}>No comments yet.</p>
        ) : (
          <div className={styles.commentList}>
            {comments.map((comment) => renderComment(comment))}
          </div>
        )}
      </section>
    </main>
  );
}
