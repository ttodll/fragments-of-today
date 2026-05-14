import { request } from "./client";
import type { VideoListItem } from "../types/video";

export type SearchParams = {
  q?: string;
  date?: string;
  emotion?: string;
};

export async function searchVideos(
  params: SearchParams
): Promise<VideoListItem[]> {
  const searchParams = new URLSearchParams();

  if (params.q) {
    searchParams.set("q", params.q);
  }

  if (params.date) {
    searchParams.set("date", params.date);
  }

  if (params.emotion) {
    searchParams.set("emotion", params.emotion);
  }

  const query = searchParams.toString();
  const path = query ? `/search?${query}` : "/search";

  return request<VideoListItem[]>(path, {
    method: "GET",
    auth: true,
  });
}
