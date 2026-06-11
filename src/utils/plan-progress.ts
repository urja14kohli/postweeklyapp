import { format, isThisWeek, parseISO, startOfWeek } from "date-fns";
import type { Plan } from "@/hooks/use-brand-data";
import { buildSlotsForPlan } from "@/utils/schedule";

export interface PlanProgressSummary {
  inQueue: number;
  posted: number;
  approved: number;
  toReview: number;
  totalSlots: number;
  filledSlots: number;
}

export function getPlanProgressSummary(plan: Plan): PlanProgressSummary {
  const slots = buildSlotsForPlan(plan);
  const totalSlots = slots.length;

  const inQueue = plan.posts.filter((p) => p.status === "scheduled").length;
  const posted = plan.posts.filter((p) => p.status === "published").length;
  const approved = plan.posts.filter((p) => p.status === "approved").length;
  const toReview = plan.posts.filter((p) => p.status === "draft" && !p.parkedAt).length;

  const filledSlots = slots.filter(
    (s) =>
      s.post &&
      (s.post.status === "scheduled" || s.post.status === "published")
  ).length;

  return { inQueue, posted, approved, toReview, totalSlots, filledSlots };
}

export function formatPlanProgressSubtitle(summary: PlanProgressSummary): string {
  const { inQueue, posted, approved, toReview, totalSlots, filledSlots } = summary;

  if (filledSlots === totalSlots && totalSlots > 0) {
    return "Week complete — all slots filled";
  }

  if (inQueue === totalSlots && totalSlots > 0) {
    return `${inQueue} of ${totalSlots} in queue`;
  }

  const parts: string[] = [];
  if (inQueue > 0) parts.push(`${inQueue} in queue`);
  if (posted > 0) parts.push(`${posted} posted`);
  if (approved > 0) parts.push(`${approved} ready to add`);
  if (toReview > 0) parts.push(`${toReview} to review`);

  return parts.length > 0 ? parts.join(" · ") : `${totalSlots} posts this week`;
}

export function isWeekComplete(summary: PlanProgressSummary): boolean {
  return summary.totalSlots > 0 && summary.filledSlots === summary.totalSlots;
}

export function getPlanPageHeading(summary: PlanProgressSummary): {
  title: string;
  subtitle: string;
} {
  const { toReview, totalSlots, filledSlots, approved, inQueue, posted } = summary;

  if (filledSlots === totalSlots && totalSlots > 0) {
    return {
      title: "All scheduled",
      subtitle: posted > 0
        ? `${posted} live · ${inQueue} waiting to publish`
        : "Your posts are queued and ready to go.",
    };
  }

  if (toReview > 0) {
    return {
      title: `${totalSlots} posts, made for you`,
      subtitle: "Hover any post and tap Approve to keep it.",
    };
  }

  if (approved > 0 && inQueue === 0 && posted === 0) {
    return {
      title: `${approved} post${approved !== 1 ? "s" : ""} ready to schedule`,
      subtitle: "Hover and tap Schedule to pick when each one goes live.",
    };
  }

  if (approved > 0) {
    return {
      title: "Your posts",
      subtitle: [
        inQueue > 0 ? `${inQueue} scheduled` : null,
        approved > 0 ? `${approved} need a time slot` : null,
        posted > 0 ? `${posted} posted` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }

  if (inQueue > 0) {
    return {
      title: "Your posts",
      subtitle: `${inQueue} of ${totalSlots} scheduled${posted > 0 ? ` · ${posted} already live` : ""}.`,
    };
  }

  return {
    title: `${totalSlots} posts, made for you`,
    subtitle: formatPlanProgressSubtitle(summary),
  };
}

export function getBatchLabel(startDate: string): string {
  const date = parseISO(startDate);
  if (isThisWeek(date, { weekStartsOn: 1 })) return "This week";
  return `Week of ${format(startOfWeek(date, { weekStartsOn: 1 }), "MMM d")}`;
}

const FREQUENCY_LABELS: Record<string, string> = {
  "3_per_week": "3 posts/week",
  "5_per_week": "5 posts/week",
  daily: "Daily",
  twice_daily: "Twice daily",
};

export function formatPostingFrequency(frequency: string): string {
  return FREQUENCY_LABELS[frequency] ?? frequency.replace(/_/g, " ");
}
