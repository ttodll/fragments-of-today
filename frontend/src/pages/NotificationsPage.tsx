import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications";
import type { AppNotification } from "../types/notification";
import styles from "./LibraryPage.module.css";
import SiteNav from "../components/SiteNav";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

function buildMessage(notification: AppNotification) {
  const actor = notification.actorUsername || "Someone";
  return `${actor} ${notification.message}`;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function refresh() {
    try {
      setLoading(true);
      setErrorMessage("");
      const data = await getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load notifications";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleRead(id: number) {
    try {
      const data = await markNotificationRead(id);
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update notification";
      alert(message);
    }
  }

  async function handleReadAll() {
    try {
      const data = await markAllNotificationsRead();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update notifications";
      alert(message);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Notifications</h1>
          <p className={styles.subtitle}>
            {unreadCount > 0
              ? `${unreadCount} unread notification${
                  unreadCount > 1 ? "s" : ""
                }`
              : "No unread notifications"}
          </p>
        </div>

        <div className={styles.headerActions}>
          <SiteNav />
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={handleReadAll}
            disabled={unreadCount === 0}
          >
            Mark all read
          </button>
        </div>
      </header>

      {loading ? (
        <section className={styles.infoCard}>
          <p className={styles.infoText}>Loading notifications...</p>
        </section>
      ) : null}

      {errorMessage ? (
        <section className={styles.errorCard}>
          <p className={styles.errorTitle}>Failed to load notifications</p>
          <p className={styles.errorText}>{errorMessage}</p>
        </section>
      ) : null}

      {!loading && !errorMessage && notifications.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>No notifications yet.</h2>
          <p className={styles.emptyText}>
            Likes and future comment activity will appear here.
          </p>
        </section>
      ) : null}

      {!loading && !errorMessage && notifications.length > 0 ? (
        <section className={styles.daySectionList}>
          {notifications.map((notification) => (
            <article key={notification.id} className={styles.videoCard}>
              <div className={styles.cardHeader}>
                <strong>{notification.readAt ? "Read" : "New"}</strong>
                <span className={styles.statusBadge}>{notification.type}</span>
              </div>

              <div className={styles.cardBody}>
                <p className={styles.field}>{buildMessage(notification)}</p>
                <p className={styles.field}>
                  <strong>Created At:</strong>{" "}
                  {formatDate(notification.createdAt)}
                </p>
              </div>

              <div className={styles.cardActions}>
                {notification.videoId ? (
                  <Link
                    className={styles.secondaryButton}
                    to={`/video/${notification.videoId}`}
                  >
                    View Memory
                  </Link>
                ) : null}

                {!notification.readAt ? (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => handleRead(notification.id)}
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </main>
  );
}
