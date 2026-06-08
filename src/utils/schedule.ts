import { format, parseISO, isSameDay } from "date-fns";
import type { Plan, Post } from "@/hooks/use-brand-data";

export const FREQUENCY_DAYS: Record<string, number[]> = {
  "3_per_week": [1, 3, 5],
  "5_per_week": [1, 2, 3, 4, 5],
  daily: [0, 1, 2, 3, 4, 5, 6],
  twice_daily: [0, 1, 2, 3, 4, 5, 6],
};

export const DEFAULT_TIMES = {
  morning: { hour: 11, minute: 0, label: "11:00 AM", short: "11 AM" },
  evening: { hour: 19, minute: 0, label: "7:00 PM", short: "7 PM" },
} as const;

export function getTimeLabel(timeSlot: string): string {
  return timeSlot === "evening" ? DEFAULT_TIMES.evening.label : DEFAULT_TIMES.morning.label;
}

export function getTimeShort(timeSlot: string): string {
  return timeSlot === "evening" ? DEFAULT_TIMES.evening.short : DEFAULT_TIMES.morning.short;
}

export type ScheduleStatusTab = "scheduled" | "drafts" | "posted";

export function filterPostsByTab(posts: Post[], tab: ScheduleStatusTab): Post[] {
  switch (tab) {
    case "scheduled":
      return posts.filter((p) => p.status === "scheduled");
    case "drafts":
      return posts.filter((p) => p.status === "draft" || p.status === "approved");
    case "posted":
      return posts.filter((p) => p.status === "published");
    default:
      return posts;
  }
}

export function formatQueueSlot(post: Post): string {
  const dateLabel = format(parseISO(post.scheduledAt), "EEEE, MMM d");
  const timeLabel = getTimeLabel(post.timeSlot);
  return `${dateLabel} at ${timeLabel}`;
}

export function formatScheduledForCopy(post: Post): string {
  const dateLabel = format(parseISO(post.scheduledAt), "EEEE, MMM d");
  const timeLabel = getTimeLabel(post.timeSlot).replace(":00", "");
  return `${dateLabel} · ${timeLabel}`;
}

export function formatPostHeaderTimestamp(post: Post): string | null {
  if (post.status === "draft" || post.status === "approved") {
    return null;
  }

  if (post.status === "scheduled") {
    const at = post.queuedAt ?? post.updatedAt;
    return format(parseISO(at), "EEE, MMM d · h:mm a");
  }

  if (post.status === "published") {
    const at = post.publishedAt ?? post.updatedAt;
    return format(parseISO(at), "EEE, MMM d · h:mm a");
  }

  return null;
}

export function getPostsForDay(posts: Post[], date: Date): Post[] {
  return posts.filter((p) => isSameDay(parseISO(p.scheduledAt), date));
}

export interface SlotEntry {
  date: Date;
  timeSlot: "morning" | "evening";
  post: Post | null;
}

export function buildSlotsForPlan(plan: Plan): SlotEntry[] {
  const days = FREQUENCY_DAYS[plan.frequency] || FREQUENCY_DAYS["5_per_week"];
  const isTwiceDaily = plan.frequency === "twice_daily";
  const startDate = parseISO(plan.startDate);
  const slots: SlotEntry[] = [];

  for (let w = 0; w < plan.weeks; w++) {
    for (const dayOfWeek of days) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + ((dayOfWeek - 1 + 7) % 7));

      const morning = new Date(date);
      morning.setHours(DEFAULT_TIMES.morning.hour, DEFAULT_TIMES.morning.minute, 0, 0);
      const morningPost = plan.posts.find(
        (p) => isSameDay(parseISO(p.scheduledAt), morning) && p.timeSlot === "morning"
      ) ?? null;
      slots.push({ date: morning, timeSlot: "morning", post: morningPost });

      if (isTwiceDaily) {
        const evening = new Date(date);
        evening.setHours(DEFAULT_TIMES.evening.hour, DEFAULT_TIMES.evening.minute, 0, 0);
        const eveningPost = plan.posts.find(
          (p) => isSameDay(parseISO(p.scheduledAt), evening) && p.timeSlot === "evening"
        ) ?? null;
        slots.push({ date: evening, timeSlot: "evening", post: eveningPost });
      }
    }
  }

  return slots.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function sortPostsBySchedule(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
  );
}

export function buildSlotsForPlans(plans: Plan[]): SlotEntry[] {
  const sorted = [...plans].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
  return sorted.flatMap((plan) => buildSlotsForPlan(plan));
}
