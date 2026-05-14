import { useState } from "react";
import { Link } from "react-router-dom";
import { findAccount } from "../api/auth";
import type { FindAccountResponse } from "../types/auth";

export default function FindAccountPage() {
  const [keyword, setKeyword] = useState("");
  const [result, setResult] = useState<FindAccountResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");
    setResult(null);

    try {
      const data = await findAccount({ keyword });
      setResult(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to find account";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 520, margin: "80px auto", padding: "0 16px" }}>
      <h1>Find Account</h1>
      <p style={{ color: "#475467" }}>
        Search by email or username. Password reset by email is not connected
        yet, so this page only helps you check which account exists.
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 12 }}>
          <label htmlFor="keyword">Email or Username</label>
          <input
            id="keyword"
            type="text"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Enter email or username"
            style={{ display: "block", width: "100%", marginTop: 6 }}
            required
          />
        </div>

        {errorMessage ? (
          <p style={{ color: "crimson" }}>{errorMessage}</p>
        ) : null}

        <button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Find Account"}
        </button>
      </form>

      {result ? (
        <section
          style={{
            marginTop: 20,
            padding: 16,
            border: "1px solid #d0d5dd",
            borderRadius: 12,
            background: "#ffffff",
          }}
        >
          {result.found && result.user ? (
            <>
              <h2 style={{ marginTop: 0 }}>Account found</h2>
              <p>
                <strong>Username:</strong> {result.user.username}
              </p>
              <p>
                <strong>Email:</strong> {result.user.email}
              </p>
              <Link to="/login">Go to Login</Link>
            </>
          ) : (
            <p style={{ margin: 0 }}>No account found.</p>
          )}
        </section>
      ) : null}

      <p style={{ marginTop: 16 }}>
        <Link to="/login">Back to Login</Link>
      </p>
    </main>
  );
}
