import { format, parseISO, isToday, isTomorrow, isPast } from "date-fns";
import { Check, Clock, Circle, ArrowRight } from "lucide-react";
import type { Brand, Plan, Post } from "@/hooks/use-brand-data";
import { getTimeLabel, getTimeShort, getBrandPostingTimes } from "@/utils/schedule";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
  offer: "Offer",
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft: { label: "Draft", color: "text-muted-foreground", bg: "bg-secondary" },
  approved: { label: "Approved", color: "text-green-700", bg: "bg-green-50" },
  scheduled: { label: "Scheduled", color: "text-blue-700", bg: "bg-blue-50" },
  published: { label: "Published", color: "text-foreground", bg: "bg-foreground/5" },
};

interface PostQueueProps {
  plan: Plan;
  brand?: Brand | null;
  compact?: boolean;
}

export default function PostQueue({ plan, brand, compact = false }: PostQueueProps) {
  const times = getBrandPostingTimes(brand ?? {});
  const sortedPosts = [...plan.posts].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
  );

  const nextPost = sortedPosts.find((p) => {
    const date = parseISO(p.scheduledAt);
    return !isPast(date) || isToday(date);
  });

  const postsToShow = compact ? sortedPosts.slice(0, 5) : sortedPosts;

  return (
    <div className="space-y-4">
      {/* Next up highlight */}
      {nextPost && !compact && (
        <div className="rounded-2xl border border-border/60 bg-foreground/[0.02] p-4">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Next up
          </p>
          <div className="flex items-start gap-3.5">
            {nextPost.imageUrl && (
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                <img src={nextPost.imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold">
                  {formatDateLabel(nextPost.scheduledAt)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {getTimeLabel(nextPost.timeSlot, times)}
                </span>
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5 line-clamp-2">
                {nextPost.caption}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {CATEGORY_LABELS[nextPost.category] || nextPost.category}
                </span>
                <StatusPill status={nextPost.status} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-0">
        {postsToShow.map((post, i) => {
          const isLast = i === postsToShow.length - 1;
          const date = parseISO(post.scheduledAt);
          const today = isToday(date);
          const past = isPast(date) && !today;

          return (
            <div key={post.id} className="flex gap-3">
              {/* Timeline line */}
              <div className="flex flex-col items-center">
                <div className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full mt-1",
                  post.status === "approved" || post.status === "published"
                    ? "bg-green-100"
                    : today
                      ? "bg-primary/10"
                      : "bg-secondary"
                )}>
                  {post.status === "approved" || post.status === "published" ? (
                    <Check className="h-2.5 w-2.5 text-green-600" />
                  ) : today ? (
                    <Circle className="h-2 w-2 fill-primary text-primary" />
                  ) : (
                    <Circle className="h-2 w-2 fill-border text-border" />
                  )}
                </div>
                {!isLast && (
                  <div className={cn(
                    "w-px flex-1 min-h-[24px]",
                    past ? "bg-green-200" : "bg-border/60"
                  )} />
                )}
              </div>

              {/* Content */}
              <div className={cn(
                "flex-1 min-w-0 pb-4",
                past && "opacity-60"
              )}>
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[12px] font-medium",
                    today ? "text-primary" : "text-foreground"
                  )}>
                    {formatDateLabel(post.scheduledAt)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {getTimeShort(post.timeSlot, times)}
                  </span>
                  <StatusPill status={post.status} />
                </div>
                <div className="flex items-start gap-2.5 mt-1.5">
                  {post.imageUrl && !compact && (
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                      <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                      {CATEGORY_LABELS[post.category] || post.category}
                    </span>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                      {post.caption}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {compact && sortedPosts.length > 5 && (
        <p className="text-[11px] text-muted-foreground text-center">
          +{sortedPosts.length - 5} more posts this week
        </p>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-medium", config.bg, config.color)}>
      {config.label}
    </span>
  );
}

function formatDateLabel(scheduledAt: string): string {
  const date = parseISO(scheduledAt);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEE, MMM d");
}
