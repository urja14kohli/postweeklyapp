import { format, parseISO, isSameDay } from "date-fns";
import type { Brand, Plan, Post } from "@/hooks/use-brand-data";
import { formatPostingFrequency } from "@/utils/plan-progress";

export const FREQUENCY_DAYS: Record<string, number[]> = {
  "3_per_week": [1, 3, 5],
  "5_per_week": [1, 2, 3, 4, 5],
  daily: [0, 1, 2, 3, 4, 5, 6],
  twice_daily: [0, 1, 2, 3, 4, 5, 6],
};

export const FREQUENCY_LABELS: Record<string, string> = {
  "3_per_week": "3 posts/week",
  "5_per_week": "5 posts/week",
  daily: "Daily",
  twice_daily: "Twice daily",
};

export interface BrandPostingTimes {
  postingMorningHour: number;
  postingMorningMinute: number;
  postingEveningHour: number;
  postingEveningMinute: number;
}

export const DEFAULT_BRAND_TIMES: BrandPostingTimes = {
  postingMorningHour: 11,
  postingMorningMinute: 0,
  postingEveningHour: 19,
  postingEveningMinute: 0,
};

export function getBrandPostingTimes(brand: Partial<BrandPostingTimes>): BrandPostingTimes {
  return {
    postingMorningHour: brand.postingMorningHour ?? DEFAULT_BRAND_TIMES.postingMorningHour,
    postingMorningMinute: brand.postingMorningMinute ?? DEFAULT_BRAND_TIMES.postingMorningMinute,
    postingEveningHour: brand.postingEveningHour ?? DEFAULT_BRAND_TIMES.postingEveningHour,
    postingEveningMinute: brand.postingEveningMinute ?? DEFAULT_BRAND_TIMES.postingEveningMinute,
  };
}

export function formatTimeFromParts(hour: number, minute: number): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return format(date, "h:mm a");
}

export function getTimeLabel(
  timeSlot: string,
  times: BrandPostingTimes | Partial<BrandPostingTimes> = DEFAULT_BRAND_TIMES
): string {
  const resolved = getBrandPostingTimes(times);
  if (timeSlot === "evening") {
    return formatTimeFromParts(resolved.postingEveningHour, resolved.postingEveningMinute);
  }
  return formatTimeFromParts(resolved.postingMorningHour, resolved.postingMorningMinute);
}

export function getTimeShort(timeSlot: string, times: BrandPostingTimes = DEFAULT_BRAND_TIMES): string {
  return getTimeLabel(timeSlot, times).replace(":00", "");
}

export function getCalendarPosts(posts: Post[]): Post[] {
  return posts.filter((p) => p.status === "scheduled" || p.status === "published");
}

export function isParkedDraft(post: Post): boolean {
  return post.status === "draft" && post.parkedAt != null;
}

export function isReviewPost(post: Post): boolean {
  if (post.status === "approved") return true;
  if (post.status === "draft" && !post.parkedAt) return true;
  return false;
}

export function getReviewPosts(posts: Post[]): Post[] {
  return posts.filter(isReviewPost);
}

export function getSavedPosts(posts: Post[]): Post[] {
  return posts.filter(isParkedDraft);
}

export function formatQueueSlot(post: Post, times?: BrandPostingTimes): string {
  const dateLabel = format(parseISO(post.scheduledAt), "EEEE, MMM d");
  const timeLabel = getTimeLabel(post.timeSlot, times);
  return `${dateLabel} at ${timeLabel}`;
}

export function formatScheduledForCopy(
  post: Post,
  timesOrBrand?: BrandPostingTimes | Partial<BrandPostingTimes>
): string {
  const times = timesOrBrand ? getBrandPostingTimes(timesOrBrand) : DEFAULT_BRAND_TIMES;
  const dateLabel = format(parseISO(post.scheduledAt), "EEEE, MMM d");
  const timeLabel = getTimeLabel(post.timeSlot, times).replace(":00", "");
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

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function formatRhythmDayRange(frequency: string): string {
  switch (frequency) {
    case "3_per_week":
      return "Mon, Wed, Fri";
    case "5_per_week":
      return "Mon–Fri";
    case "daily":
    case "twice_daily":
      return "Every day";
    default:
      return "";
  }
}

export function getConfiguredSlotLabels(
  frequency: string,
  times: BrandPostingTimes = DEFAULT_BRAND_TIMES
): string[] {
  const days = FREQUENCY_DAYS[frequency] || FREQUENCY_DAYS["5_per_week"];
  const isTwiceDaily = frequency === "twice_daily";
  const labels: string[] = [];

  for (const dayOfWeek of days) {
    const dayName = DAY_NAMES[((dayOfWeek - 1 + 7) % 7)];
    labels.push(`${dayName} ${getTimeLabel("morning", times)}`);
    if (isTwiceDaily) {
      labels.push(`${dayName} ${getTimeLabel("evening", times)}`);
    }
  }

  return labels;
}

export interface RhythmSlotLabel {
  dayOfWeek: number;
  timeSlot: "morning" | "evening";
  dayLabel: string;
  timeLabel: string;
}

export function buildRhythmSlots(
  frequency: string,
  brand: Partial<BrandPostingTimes> & { postingFrequency?: string }
): RhythmSlotLabel[] {
  const times = getBrandPostingTimes(brand);
  const days = FREQUENCY_DAYS[frequency] || FREQUENCY_DAYS["5_per_week"];
  const isTwiceDaily = frequency === "twice_daily";
  const slots: RhythmSlotLabel[] = [];

  for (const dayOfWeek of days) {
    const dayName = DAY_NAMES[((dayOfWeek - 1 + 7) % 7)];
    slots.push({
      dayOfWeek,
      timeSlot: "morning",
      dayLabel: dayName,
      timeLabel: getTimeLabel("morning", times),
    });
    if (isTwiceDaily) {
      slots.push({
        dayOfWeek,
        timeSlot: "evening",
        dayLabel: dayName,
        timeLabel: getTimeLabel("evening", times),
      });
    }
  }

  return slots;
}

function formatRhythmSummaryFromParts(
  frequency: string,
  times: BrandPostingTimes = DEFAULT_BRAND_TIMES
): string {
  const freqLabel = formatPostingFrequency(frequency);
  const dayRange = formatRhythmDayRange(frequency);
  const primaryTime = getTimeLabel("morning", times);

  if (frequency === "twice_daily") {
    const eveningTime = getTimeLabel("evening", times);
    return `${freqLabel} · ${dayRange} · ${primaryTime} & ${eveningTime}`;
  }

  return `${freqLabel} · ${dayRange} · ${primaryTime}`;
}

export function formatRhythmSummary(
  frequencyOrBrand: string | (Partial<BrandPostingTimes> & { postingFrequency?: string }),
  times?: BrandPostingTimes
): string {
  if (typeof frequencyOrBrand === "string") {
    return formatRhythmSummaryFromParts(frequencyOrBrand, times);
  }
  return formatRhythmSummaryFromParts(
    frequencyOrBrand.postingFrequency ?? "5_per_week",
    getBrandPostingTimes(frequencyOrBrand)
  );
}

export function buildSlotsForPlan(
  plan: Plan,
  brandTimes: BrandPostingTimes = DEFAULT_BRAND_TIMES
): SlotEntry[] {
  const days = FREQUENCY_DAYS[plan.frequency] || FREQUENCY_DAYS["5_per_week"];
  const isTwiceDaily = plan.frequency === "twice_daily";
  const startDate = parseISO(plan.startDate);
  const slots: SlotEntry[] = [];

  for (let w = 0; w < plan.weeks; w++) {
    for (const dayOfWeek of days) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + ((dayOfWeek - 1 + 7) % 7));

      const morning = new Date(date);
      morning.setHours(brandTimes.postingMorningHour, brandTimes.postingMorningMinute, 0, 0);
      const morningPost =
        plan.posts.find(
          (p) => isSameDay(parseISO(p.scheduledAt), morning) && p.timeSlot === "morning"
        ) ?? null;
      slots.push({ date: morning, timeSlot: "morning", post: morningPost });

      if (isTwiceDaily) {
        const evening = new Date(date);
        evening.setHours(brandTimes.postingEveningHour, brandTimes.postingEveningMinute, 0, 0);
        const eveningPost =
          plan.posts.find(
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

export function buildSlotsForPlans(
  plans: Plan[],
  brandTimes: BrandPostingTimes = DEFAULT_BRAND_TIMES
): SlotEntry[] {
  const sorted = [...plans].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
  return sorted.flatMap((plan) => buildSlotsForPlan(plan, brandTimes));
}

export function buildSlotsForHorizon(
  brand: Pick<Brand, "postingFrequency"> & Partial<BrandPostingTimes>,
  plans: Plan[],
  daysAhead = 42
): SlotEntry[] {
  const frequency = brand.postingFrequency ?? "5_per_week";
  const brandTimes = getBrandPostingTimes(brand);
  const days = FREQUENCY_DAYS[frequency] || FREQUENCY_DAYS["5_per_week"];
  const isTwiceDaily = frequency === "twice_daily";
  const allPosts = plans.flatMap((p) => p.posts);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const slots: SlotEntry[] = [];

  for (let d = 0; d < daysAhead; d++) {
    const date = new Date(startOfToday);
    date.setDate(date.getDate() + d);
    const dayOfWeek = date.getDay();

    if (!days.includes(dayOfWeek)) continue;

    const morning = new Date(date);
    morning.setHours(brandTimes.postingMorningHour, brandTimes.postingMorningMinute, 0, 0);
    const morningPost =
      allPosts.find(
        (p) => isSameDay(parseISO(p.scheduledAt), morning) && p.timeSlot === "morning"
      ) ?? null;
    slots.push({ date: morning, timeSlot: "morning", post: morningPost });

    if (isTwiceDaily) {
      const evening = new Date(date);
      evening.setHours(brandTimes.postingEveningHour, brandTimes.postingEveningMinute, 0, 0);
      const eveningPost =
        allPosts.find(
          (p) => isSameDay(parseISO(p.scheduledAt), evening) && p.timeSlot === "evening"
        ) ?? null;
      slots.push({ date: evening, timeSlot: "evening", post: eveningPost });
    }
  }

  return slots.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function getUpcomingSlots(slots: SlotEntry[], limit?: number): SlotEntry[] {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const upcoming = slots.filter((s) => s.date >= startOfToday);
  return limit !== undefined ? upcoming.slice(0, limit) : upcoming;
}

export function groupSlotsByDay(
  slots: SlotEntry[]
): { date: Date; slots: SlotEntry[] }[] {
  const groups: { date: Date; slots: SlotEntry[] }[] = [];
  for (const slot of slots) {
    const last = groups[groups.length - 1];
    if (last && isSameDay(last.date, slot.date)) {
      last.slots.push(slot);
    } else {
      groups.push({ date: slot.date, slots: [slot] });
    }
  }
  return groups;
}

export function formatQueueDayLabel(date: Date): string {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const datePart = format(date, "MMM d");
  if (isSameDay(date, today)) return `Today · ${datePart}`;
  if (isSameDay(date, tomorrow)) return `Tomorrow · ${datePart}`;
  return `${format(date, "EEEE")} · ${datePart}`;
}

export function findNextScheduledPost(posts: Post[]): Post | null {
  const now = Date.now();
  const scheduled = posts
    .filter((p) => p.status === "scheduled")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  return scheduled.find((p) => new Date(p.scheduledAt).getTime() >= now) ?? scheduled[0] ?? null;
}

const QUEUE_STATUSES = new Set(["approved", "scheduled", "published"]);

function isQueueStatus(status: string): boolean {
  return QUEUE_STATUSES.has(status);
}

export function formatPostDownloadFilename(
  post: Post,
  brand: Pick<Brand, "postingFrequency"> & Partial<BrandPostingTimes>,
  plans: Plan[]
): string {
  const brandTimes = getBrandPostingTimes(brand);
  const slots = buildSlotsForPlans(plans, brandTimes);
  const grouped = groupSlotsByDay(slots);

  for (const { date, slots: daySlots } of grouped) {
    const isFocusDay = daySlots.some(
      (slot) =>
        slot.post?.id === post.id ||
        (isSameDay(parseISO(post.scheduledAt), date) && slot.timeSlot === post.timeSlot)
    );
    if (!isFocusDay) continue;

    const numberedPosts = daySlots
      .map((slot) => slot.post)
      .filter((p): p is Post => {
        if (!p) return false;
        if (p.id === post.id) return true;
        return isQueueStatus(p.status);
      });

    const index = numberedPosts.findIndex((p) => p.id === post.id);
    const postNo = index >= 0 ? index + 1 : 1;
    const dateStr = format(date, "MM-dd");
    return `post no. ${postNo}_${dateStr}.jpg`;
  }

  const dateStr = format(parseISO(post.scheduledAt), "MM-dd");
  return `post no. 1_${dateStr}.jpg`;
}
