export type Visibility = "PRIVATE" | "FRIENDS" | "PUBLIC";
export type MediaType = "VIDEO" | "IMAGE" | "video" | "image";

export type VideoStatus =
  | "PROCESSING"
  | "READY"
  | "FAILED"
  | "STT_DONE"
  | "DONE";

export type VideoSegment = {
  id?: number;
  startSec: number;
  endSec: number;
  text: string;
  keywords?: string[];
  emotion: string;
};

export type VideoListItem = {
  id: number;
  userId?: number;
  username?: string;
  ownerUsername?: string;
  fileName?: string;
  thumbnailFileName?: string | null;
  videoUrl?: string;
  createdAt: string;
  visibility: Visibility;
  transcript?: string;
  summary: string;
  emotion: string;
  status: VideoStatus | string;
  aiTags: string[];
  userTags: string[];
  type?: MediaType;
  likeCount?: number;
};

export type VideoDetail = {
  id: number;
  userId: number;
  username?: string;
  ownerUsername?: string;
  fileName?: string;
  thumbnailFileName?: string | null;
  videoUrl?: string;
  audioFileName?: string | null;
  subtitleFileName?: string | null;
  subtitleUrl?: string | null;
  createdAt: string;
  visibility: Visibility;
  transcript: string;
  summary: string;
  emotion: string;
  status: VideoStatus | string;
  errorMessage?: string | null;
  aiTags: string[];
  userTags: string[];
  segments: VideoSegment[];
  type?: MediaType;
  likeCount?: number;
};
