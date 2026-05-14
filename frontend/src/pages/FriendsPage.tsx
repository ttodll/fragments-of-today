import { FormEvent, useEffect, useState } from "react";
import SiteNav from "../components/SiteNav";
import {
  acceptFriendRequest,
  getFriends,
  getReceivedFriendRequests,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
} from "../api/friends";
import type { Friend, FriendRequest } from "../types/friend";

function getRequestSenderName(request: FriendRequest) {
  return (
    request.sender_username ||
    request.senderUsername ||
    request.sender_email ||
    request.senderEmail ||
    `User ${request.sender_id ?? request.senderId ?? ""}`
  );
}

function getRequestDate(request: FriendRequest) {
  return request.created_at || request.createdAt || "";
}

function getFriendDate(friend: Friend) {
  return friend.friended_at || friend.friendedAt || "";
}

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

const cardStyle = {
  border: "1px solid #eaecf0",
  borderRadius: 18,
  padding: 24,
  background: "#ffffff",
} as const;

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 12,
  border: "1px solid #d0d5dd",
  boxSizing: "border-box",
  font: "inherit",
} as const;

const primaryButtonStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 12,
  border: "none",
  background: "#101828",
  color: "#ffffff",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 700,
} as const;

const secondaryButtonStyle = {
  padding: "9px 12px",
  borderRadius: 10,
  border: "1px solid #d0d5dd",
  background: "#ffffff",
  color: "#101828",
  cursor: "pointer",
  font: "inherit",
} as const;

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [receiverIdentifier, setReceiverIdentifier] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [processingRequestIds, setProcessingRequestIds] = useState<number[]>(
    []
  );
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setErrorMessage("");

      const [friendsData, requestsData] = await Promise.all([
        getFriends(),
        getReceivedFriendRequests(),
      ]);

      setFriends(friendsData);
      setRequests(requestsData);
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Failed to load friends.";
      setErrorMessage(nextMessage);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSendRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const identifier = receiverIdentifier.trim();
    if (!identifier) {
      setMessage("");
      setErrorMessage("Enter a username or email.");
      return;
    }

    try {
      setSubmitting(true);
      setMessage("");
      setErrorMessage("");

      await sendFriendRequest(identifier);

      setReceiverIdentifier("");
      setMessage("Friend request sent.");
      await loadData();
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Failed to send request.";
      setErrorMessage(nextMessage);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAccept(requestId: number) {
    try {
      setProcessingRequestIds((prev) => [...prev, requestId]);
      setMessage("");
      setErrorMessage("");
      await acceptFriendRequest(requestId);

      setRequests((prev) => prev.filter((request) => request.id !== requestId));
      setMessage("Friend request accepted.");
      await loadData();
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Failed to accept request.";
      setErrorMessage(nextMessage);
      await loadData();
    } finally {
      setProcessingRequestIds((prev) => prev.filter((id) => id !== requestId));
    }
  }

  async function handleReject(requestId: number) {
    try {
      setProcessingRequestIds((prev) => [...prev, requestId]);
      setMessage("");
      setErrorMessage("");
      await rejectFriendRequest(requestId);

      setRequests((prev) => prev.filter((request) => request.id !== requestId));
      setMessage("Friend request rejected.");
      await loadData();
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Failed to reject request.";
      setErrorMessage(nextMessage);
      await loadData();
    } finally {
      setProcessingRequestIds((prev) => prev.filter((id) => id !== requestId));
    }
  }

  async function handleRemove(friend: Friend) {
    const name = friend.username || friend.email || `User ${friend.id}`;
    const confirmed = window.confirm(`Remove ${name} from friends?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setErrorMessage("");
      await removeFriend(friend.id);
      setMessage("Friend removed.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to remove friend."
      );
    }
  }

  return (
    <main style={{ maxWidth: 1080, margin: "40px auto", padding: "0 16px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 24,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 8px" }}>Friends</h1>
          <p style={{ margin: 0, color: "#475467" }}>
            Add friends by username or email, manage requests, and control who
            can see FRIENDS visibility memories.
          </p>
        </div>
        <SiteNav />
      </header>

      {message ? (
        <section
          style={{
            border: "1px solid #abefc6",
            borderRadius: 16,
            padding: 16,
            background: "#ecfdf3",
            color: "#027a48",
            marginBottom: 20,
            fontWeight: 700,
          }}
        >
          {message}
        </section>
      ) : null}

      {errorMessage ? (
        <section
          style={{
            border: "1px solid #fecdca",
            borderRadius: 16,
            padding: 16,
            background: "#fef3f2",
            color: "#b42318",
            marginBottom: 20,
            fontWeight: 700,
          }}
        >
          {errorMessage}
        </section>
      ) : null}

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 20,
          marginBottom: 24,
        }}
      >
        <article style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>Add Friend</h2>
          <p style={{ color: "#475467" }}>
            Enter a username or email. Numeric user IDs still work too.
          </p>

          <form
            onSubmit={handleSendRequest}
            style={{ display: "grid", gap: 12 }}
          >
            <label style={{ fontWeight: 700 }} htmlFor="friendIdentifier">
              Username or Email
            </label>
            <input
              id="friendIdentifier"
              value={receiverIdentifier}
              onChange={(event) => setReceiverIdentifier(event.target.value)}
              placeholder="test3 or test3@example.com"
              style={inputStyle}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                ...primaryButtonStyle,
                opacity: submitting ? 0.7 : 1,
                cursor: submitting ? "default" : "pointer",
              }}
            >
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </form>
        </article>

        <article style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>Received Requests</h2>
          {loading ? <p>Loading...</p> : null}
          {!loading && requests.length === 0 ? (
            <p>No pending requests.</p>
          ) : null}

          <div style={{ display: "grid", gap: 12 }}>
            {requests.map((request) => {
              const requestProcessing = processingRequestIds.includes(
                request.id
              );

              return (
                <div
                  key={request.id}
                  style={{
                    border: "1px solid #eaecf0",
                    borderRadius: 14,
                    padding: 14,
                    background: "#fcfcfd",
                  }}
                >
                  <strong>{getRequestSenderName(request)}</strong>
                  <p style={{ margin: "6px 0", color: "#667085" }}>
                    Requested at {formatDate(getRequestDate(request))}
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      disabled={requestProcessing}
                      style={{
                        ...secondaryButtonStyle,
                        opacity: requestProcessing ? 0.7 : 1,
                        cursor: requestProcessing ? "default" : "pointer",
                      }}
                      onClick={() => handleAccept(request.id)}
                    >
                      {requestProcessing ? "Processing..." : "Accept"}
                    </button>
                    <button
                      type="button"
                      disabled={requestProcessing}
                      style={{
                        ...secondaryButtonStyle,
                        opacity: requestProcessing ? 0.7 : 1,
                        cursor: requestProcessing ? "default" : "pointer",
                      }}
                      onClick={() => handleReject(request.id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>My Friends</h2>
            <p style={{ margin: "8px 0 0", color: "#475467" }}>
              FRIENDS visibility posts are shared with these users.
            </p>
          </div>
          <button type="button" style={secondaryButtonStyle} onClick={loadData}>
            Refresh
          </button>
        </div>

        {loading ? <p>Loading...</p> : null}
        {!loading && friends.length === 0 ? <p>No friends yet.</p> : null}

        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          {friends.map((friend) => (
            <div
              key={friend.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                border: "1px solid #eaecf0",
                borderRadius: 14,
                padding: 14,
                background: "#fcfcfd",
              }}
            >
              <div>
                <strong>{friend.username || `User ${friend.id}`}</strong>
                <p style={{ margin: "4px 0", color: "#667085" }}>
                  {friend.email || "-"}
                </p>
                <p style={{ margin: 0, color: "#667085", fontSize: 13 }}>
                  Friends since {formatDate(getFriendDate(friend))}
                </p>
              </div>
              <button
                type="button"
                style={secondaryButtonStyle}
                onClick={() => handleRemove(friend)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
