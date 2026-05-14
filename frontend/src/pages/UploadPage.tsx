import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { uploadVideo } from "../api/videos";
import styles from "./UploadPage.module.css";

type Visibility = "PRIVATE" | "FRIENDS" | "PUBLIC";

export default function UploadPage() {
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");
  const [userTagsInput, setUserTagsInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      setSuccessMessage("");
      setErrorMessage("Please select a file.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");
      setSuccessMessage("");

      const tags = userTagsInput
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const created = await uploadVideo({
        file,
        visibility,
        userTags: tags,
      });

      setSuccessMessage(
        "Upload completed successfully. Opening detail page..."
      );

      if (created?.id) {
        navigate(`/video/${created.id}`, { replace: true });
      } else {
        navigate("/library", {
          replace: true,
          state: { uploadedVideoId: null },
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      setErrorMessage(message);
      setSuccessMessage("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <Link to="/library" className={styles.backLink}>
              ← Back to Library
            </Link>
            <h1 className={styles.title}>Upload Media</h1>
            <p className={styles.description}>
              Upload a video or image and save optional visibility and user
              tags.
            </p>
          </div>

          <div className={styles.headerActions}>
            <Link to="/library" className={styles.secondaryButton}>
              Library
            </Link>
            <Link to="/search" className={styles.secondaryButton}>
              Search
            </Link>
            <Link to="/calendar" className={styles.secondaryButton}>
              Calendar
            </Link>
          </div>
        </div>
      </header>

      <section className={styles.formCard}>
        <div className={styles.cardIntro}>
          <p className={styles.eyebrow}>New Memory</p>
          <h2 className={styles.sectionTitle}>
            Save a new video or image diary entry
          </h2>
          <p className={styles.sectionText}>
            Choose a file, decide who can see it, and add your own tags.
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.fieldGroup}>
            <label htmlFor="videoFile" className={styles.label}>
              File
            </label>
            <input
              id="videoFile"
              type="file"
              accept="video/*,image/*"
              onChange={(event) => {
                const selectedFile = event.target.files?.[0] ?? null;
                setFile(selectedFile);
              }}
              className={styles.fileInput}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="visibility" className={styles.label}>
              Visibility
            </label>
            <select
              id="visibility"
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as Visibility)
              }
              className={styles.select}
            >
              <option value="PRIVATE">PRIVATE</option>
              <option value="FRIENDS">FRIENDS</option>
              <option value="PUBLIC">PUBLIC</option>
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="userTags" className={styles.label}>
              User Tags
            </label>
            <input
              id="userTags"
              type="text"
              value={userTagsInput}
              onChange={(event) => setUserTagsInput(event.target.value)}
              placeholder="cat, spring, campus"
              className={styles.textInput}
            />
          </div>

          {file && (
            <div className={styles.fileInfoCard}>
              <p>
                <strong>Selected:</strong> {file.name}
              </p>
              <p>
                <strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          )}

          {errorMessage && (
            <div className={styles.errorCard}>{errorMessage}</div>
          )}
          {successMessage && (
            <div className={styles.successCard}>{successMessage}</div>
          )}

          <div className={styles.formActions}>
            <button
              type="submit"
              disabled={loading}
              className={styles.primaryButton}
            >
              {loading ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
