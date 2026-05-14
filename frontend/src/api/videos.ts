import { authStore } from "../store/authStore";
import type { VideoComment, VideoDetail, VideoListItem } from "../types/video";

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

export async function getMyVideos() {
  return request<VideoListItem[]>("/videos");
}

export async function getFeedVideos() {
  return request<VideoListItem[]>("/videos/feed");
}

export async function getCommunityVideos() {
  return request<VideoListItem[]>("/videos/community");
}

export async function getVideoDetail(id: number) {
  return request<VideoDetail>(`/videos/${id}`);
}

export async function uploadVideo(params: {
  file: File;
  visibility: "PRIVATE" | "FRIENDS" | "PUBLIC";
  userTags: string[];
}) {
  const token = getAccessToken();
  const formData = new FormData();

  formData.append("video", params.file);
  formData.append("visibility", params.visibility);
  formData.append("userTags", JSON.stringify(params.userTags));

  const response = await fetch(`${API_BASE_URL}/videos`, {
    method: "POST",
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401) {
      authStore.clearSession();
    }

    const message = await parseErrorMessage(response, "Upload failed");
    throw new Error(message);
  }

  return response.json();
}

export async function deleteVideo(id: number) {
  return request<void>(`/videos/${id}`, {
    method: "DELETE",
  });
}

export async function updateVideoMeta(params: {
  id: number;
  visibility: "PRIVATE" | "FRIENDS" | "PUBLIC";
  userTags: string[];
}) {
  await request(`/videos/${params.id}/visibility`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      visibility: params.visibility,
    }),
  });

  await request(`/videos/${params.id}/user-tags`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userTags: params.userTags,
    }),
  });

  return getVideoDetail(params.id);
}

export async function likeVideo(id: number) {
  return request<{ count: number; liked: boolean }>(`/videos/${id}/like`, {
    method: "POST",
  });
}

export async function unlikeVideo(id: number) {
  return request<{ count: number; liked: boolean }>(`/videos/${id}/like`, {
    method: "DELETE",
  });
}

export async function getLikes(id: number) {
  return request<{ count: number; liked: boolean }>(`/videos/${id}/likes`);
}

export async function getComments(videoId: number) {
  return request<VideoComment[]>(`/videos/${videoId}/comments`);
}

export async function createComment(params: {
  videoId: number;
  content: string;
  parentId?: number | null;
}) {
  return request<VideoComment[]>(`/videos/${params.videoId}/comments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content: params.content,
      parentId: params.parentId ?? null,
    }),
  });
}

export async function updateComment(params: {
  videoId: number;
  commentId: number;
  content: string;
}) {
  return request<VideoComment[]>(
    `/videos/${params.videoId}/comments/${params.commentId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: params.content,
      }),
    }
  );
}

export async function deleteComment(params: {
  videoId: number;
  commentId: number;
}) {
  return request<VideoComment[]>(
    `/videos/${params.videoId}/comments/${params.commentId}`,
    {
      method: "DELETE",
    }
  );
}

export const getExploreVideos = getCommunityVideos;
