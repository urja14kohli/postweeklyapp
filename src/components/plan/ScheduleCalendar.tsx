import { useState } from "react";
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  parseISO,
  addWeeks,
  subWeeks,
  isWithinInterval,
} from "date-fns";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import PostPreview from "./PostPreview";
import PostActionDock from "./PostActionDock";
import { getPostsForDay, formatPostHeaderTimestamp } from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface ScheduleCalendarProps {
  brandId: string;
  posts: Post[];
  brandName: string;
  brandInitial: string;
}

export default function ScheduleCalendar({
  brandId,
  posts,
  brandName,
  brandInitial,
}: ScheduleCalendarProps) {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const previewProps = {
    brandName,
    brandInitial,
    ...useIgPreviewIdentity(brandId, brandName, brandInitial),
  };

  const start = weekStart;
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });

  const weekHasPosts = posts.some((p) => {
    const d = parseISO(p.scheduledAt);
    return isWithinInterval(d, { start, end });
  });

  function openPost(post: Post) {
    setSelectedPost(post);
    setEditCaption(post.caption);
  }

  return (
    <div className="flex gap-5">
      <div
        className={cn(
          "flex-1 overflow-hidden rounded-2xl border border-border/60 transition-all",
          selectedPost && "max-w-[calc(100%-340px)]"
        )}
      >
        <div className="flex items-center justify-between border-b border-border/40 bg-secondary/30 px-4 py-2">
          <button
            onClick={() => setWeekStart((w) => subWeeks(w, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="text-[12px] font-semibold">
            {format(start, "MMM d")} – {format(end, "MMM d, yyyy")}
          </p>
          <button
            onClick={() => setWeekStart((w) => addWeeks(w, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-border/40 bg-secondary/30">
          {days.map((date) => (
            <div key={date.toISOString()} className="px-2 py-3 text-center">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {format(date, "EEE")}
              </p>
              <p
                className={cn(
                  "mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-semibold",
                  isToday(date) ? "bg-primary text-primary-foreground" : "text-foreground"
                )}
              >
                {format(date, "d")}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 min-h-[360px]">
          {days.map((date) => {
            const postsForDay = getPostsForDay(posts, date);
            const today = isToday(date);

            return (
              <div
                key={date.toISOString()}
                className={cn(
                  "border-r border-border/30 last:border-r-0 p-1.5",
                  today && "bg-primary/[0.02]"
                )}
              >
                {postsForDay.length === 0 ? (
                  <div className="flex h-full min-h-[80px] items-center justify-center">
                    <div className="h-1.5 w-1.5 rounded-full bg-border/60" />
                  </div>
                ) : postsForDay.length === 1 ? (
                  <button
                    onClick={() => openPost(postsForDay[0])}
                    className={cn(
                      "w-full overflow-hidden rounded-xl transition-all hover:opacity-90",
                      selectedPost?.id === postsForDay[0].id && "ring-2 ring-primary"
                    )}
                  >
                    {postsForDay[0].imageUrl ? (
                      <img
                        src={postsForDay[0].imageUrl}
                        alt=""
                        className="aspect-square w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-secondary text-[10px] text-muted-foreground">
                        No image
                      </div>
                    )}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-0.5">
                    {postsForDay.map((post) => (
                      <button
                        key={post.id}
                        onClick={() => openPost(post)}
                        className={cn(
                          "overflow-hidden rounded-lg transition-all hover:opacity-90",
                          selectedPost?.id === post.id && "ring-2 ring-primary"
                        )}
                      >
                        {post.imageUrl ? (
                          <img src={post.imageUrl} alt="" className="aspect-square w-full object-cover" />
                        ) : (
                          <div className="flex aspect-square items-center justify-center bg-secondary text-[8px] text-muted-foreground">
                            —
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!weekHasPosts && (
          <p className="py-6 text-center text-[12px] text-muted-foreground">
            No posts this week — use arrows to browse other weeks
          </p>
        )}
      </div>

      {selectedPost && (
        <div className="w-[320px] shrink-0 space-y-3 animate-in slide-in-from-right-4 duration-200">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold">
              {formatPostHeaderTimestamp(selectedPost) ??
                format(parseISO(selectedPost.scheduledAt), "EEEE, MMM d")}
            </p>
            <button
              onClick={() => setSelectedPost(null)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <PostPreview post={selectedPost} {...previewProps} />

          {selectedPost.status === "published" && selectedPost.instagramPermalink && (
            <a
              href={selectedPost.instagramPermalink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-4 py-2.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View on Instagram
            </a>
          )}

          {selectedPost.status === "draft" && (
            <textarea
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-border/60 bg-secondary/30 px-3.5 py-3 text-[12px] resize-none focus:outline-none focus:ring-1 focus:ring-foreground/10"
            />
          )}

          {selectedPost.status !== "published" && (
            <div className="pt-1">
              <PostActionDock
                post={selectedPost}
                brandId={brandId}
                caption={selectedPost.status === "draft" ? editCaption : undefined}
                onSuccess={() => setSelectedPost(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
