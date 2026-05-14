import { authStore } from "../store/authStore";
import type { ActionResult, Friend, FriendRequest } from "../types/friend";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

function getAccessToken() {
  return authStore.getAccessToken() ?? "";
}

async function parseErrorMessage(response: Response, fallback: string) {
  const contentType = response.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof (data as { message?: unknown }).message === "string"
      ) {
        return (data as { message: string }).message;
      }
      return fallback;
    }

    const text = await response.text();
    return text || fallback;
  } catch {
    return fallback;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      authStore.clearSession();
    }

    const message = await parseErrorMessage(response, "Request failed");
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export async function getFriends() {
  return request<Friend[]>("/friends");
}

export async function getReceivedFriendRequests() {
  return request<FriendRequest[]>("/friends/requests");
}

export async function sendFriendRequest(receiverIdentifier: string) {
  return request<FriendRequest>("/friends/requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ receiverIdentifier }),
  });
}

export async function acceptFriendRequest(requestId: number) {
  return request<ActionResult>(`/friends/requests/${requestId}/accept`, {
    method: "POST",
  });
}

export async function rejectFriendRequest(requestId: number) {
  return request<ActionResult>(`/friends/requests/${requestId}/reject`, {
    method: "POST",
  });
}

export async function removeFriend(friendId: number) {
  return request<ActionResult>(`/friends/${friendId}`, {
    method: "DELETE",
  });
}
