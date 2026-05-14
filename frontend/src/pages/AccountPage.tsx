import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import { changePassword, deleteAccount, getMe } from "../api/auth";
import type { AuthUser } from "../types/auth";
import { useAuthStore } from "../store/authStore";

export default function AccountPage() {
  const navigate = useNavigate();
  const { user: sessionUser, clearSession } = useAuthStore();

  const [user, setUser] = useState<AuthUser | null>(sessionUser ?? null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchMe() {
      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getMe();
        setUser(data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load account.";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    }

    fetchMe();
  }, []);

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChangingPassword(true);
    setPasswordMessage("");
    setPasswordError("");

    try {
      const result = await changePassword({ currentPassword, newPassword });
      setPasswordMessage(result.message || "Password changed.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to change password.";
      setPasswordError(message);
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleDeleteAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const ok = window.confirm(
      "Delete this account? This will delete your memories, comments, likes, friendships, and cannot be undone."
    );

    if (!ok) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteAccount({ password: deletePassword });
      clearSession();
      navigate("/login", { replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete account.";
      setDeleteError(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 16px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ marginBottom: 6 }}>Account</h1>
          <p style={{ margin: 0, color: "#475467" }}>
            Manage your login information and account status.
          </p>
        </div>

        <SiteNav context="account" />
      </header>

      {loading ? <p>Loading account...</p> : null}
      {errorMessage ? <p style={{ color: "crimson" }}>{errorMessage}</p> : null}

      {user ? (
        <section
          style={{
            border: "1px solid #eaecf0",
            borderRadius: 16,
            padding: 18,
            marginBottom: 20,
            background: "#ffffff",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Profile</h2>
          <p>
            <strong>Username:</strong> {user.username}
          </p>
          <p>
            <strong>Email:</strong> {user.email}
          </p>
          <p>
            <strong>User ID:</strong> {user.id}
          </p>
          {user.createdAt ? (
            <p>
              <strong>Created At:</strong>{" "}
              {new Date(user.createdAt).toLocaleString()}
            </p>
          ) : null}
        </section>
      ) : null}

      <section
        style={{
          border: "1px solid #eaecf0",
          borderRadius: 16,
          padding: 18,
          marginBottom: 20,
          background: "#ffffff",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Change Password</h2>
        <form onSubmit={handleChangePassword}>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="currentPassword">Current password</label>
            <input
              id="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              style={{ display: "block", width: "100%", marginTop: 6 }}
              required
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              style={{ display: "block", width: "100%", marginTop: 6 }}
              minLength={6}
              required
            />
          </div>

          {passwordError ? (
            <p style={{ color: "crimson" }}>{passwordError}</p>
          ) : null}
          {passwordMessage ? (
            <p style={{ color: "green" }}>{passwordMessage}</p>
          ) : null}

          <button type="submit" disabled={changingPassword}>
            {changingPassword ? "Changing..." : "Change Password"}
          </button>
        </form>
      </section>

      <section
        style={{
          border: "1px solid #fecdca",
          borderRadius: 16,
          padding: 18,
          background: "#fef3f2",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#b42318" }}>Delete Account</h2>
        <p style={{ color: "#7a271a" }}>
          This permanently deletes your account and related memories. Enter your
          password to confirm.
        </p>

        <form onSubmit={handleDeleteAccount}>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="deletePassword">Password</label>
            <input
              id="deletePassword"
              type="password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              style={{ display: "block", width: "100%", marginTop: 6 }}
              required
            />
          </div>

          {deleteError ? (
            <p style={{ color: "crimson" }}>{deleteError}</p>
          ) : null}

          <button
            type="submit"
            disabled={deleting}
            style={{ color: "#b42318" }}
          >
            {deleting ? "Deleting..." : "Delete Account"}
          </button>
        </form>
      </section>
    </main>
  );
}
