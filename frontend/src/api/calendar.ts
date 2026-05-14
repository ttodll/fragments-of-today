import { request } from "./client";
import type { VideoListItem } from "../types/video";

export type CalendarSummaryItem = {
  date: string;
  count: number;
  emotion: string;
};

export async function getCalendarSummary(month: string) {
  return request<CalendarSummaryItem[]>(`/calendar/summary?month=${month}`, {
    method: "GET",
    auth: true,
  });
}

export async function getCalendarVideosByDate(date: string) {
  return request<VideoListItem[]>(`/calendar/date/${date}`, {
    method: "GET",
    auth: true,
  });
}
