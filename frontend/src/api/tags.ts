import { request } from "./client";
import type { VideoListItem } from "../types/video";

export type TagItem = {
  tag: string;
  count: number;
  type: "AI" | "USER";
};

export async function getMyTags() {
  return request<TagItem[]>("/tags", {
    method: "GET",
    auth: true,
  });
}

export async function getVideosByTag(tag: string) {
  return request<VideoListItem[]>(`/tags/${encodeURIComponent(tag)}`, {
    method: "GET",
    auth: true,
  });
}
