import { useState } from "react";
import {
  format,
  isToday,
  isTomorrow,
  isPast,
  parseISO,
  isSameDay,
} from "date-fns";
import { Clock, MoreHorizontal, Eye, X } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { filterPostsByTab, getTimeLabel, type ScheduleStatusTab, type SlotEntry } from "@/utils/schedule";
import PostPreview from "./PostPreview";
import PostActionDock from "./PostActionDock";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import { cn } from "@/lib/utils";

interface ScheduleQueueProps {
  brandId: string;
  tab: ScheduleStatusTab;
  brandName: string;
  brandInitial: string;
  slots: SlotEntry[];
  allPosts: Post[];
}

function formatDayLabel(date: Date): string {
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEEE · MMM d");
}

function emptySlotLabel(post: Post | null | undefined): string {
  if (!post) return "Waiting for review";
  if (post.status === "approved") return "Approved — add from Plan";
  if (post.status === "draft") return "Waiting for review";
  return "Empty slot";
}

export default function ScheduleQueue({
  brandId,
  tab,
  brandName,
  brandInitial,
  slots: allSlots,
  allPosts,
}: ScheduleQueueProps) {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const previewProps = {
    brandName,
    brandInitial,
    ...useIgPreviewIdentity(brandId, brandName, brandInitial),
  };

  const slots = allSlots.map((slot) => ({
    ...slot,
    post:
      slot.post && filterPostsByTab([slot.post], tab).length > 0 ? slot.post : null,
  }));

  const grouped = slots.reduce<{ date: Date; slots: typeof slots }[]>((acc, slot) => {
    const last = acc[acc.length - 1];
    if (last && isSameDay(last.date, slot.date)) {
      last.slots.push(slot);
    } else {
      acc.push({ date: slot.date, slots: [slot] });
    }
    return acc;
  }, []);

  const nextSlot = allSlots.find((s) => {
    if (!s.post || s.post.status !== "scheduled") return false;
    const date = s.date;
    return !isPast(date) || isToday(date);
  });

  if (tab === "drafts") {
    const waitingPosts = allPosts.filter(
      (p) => p.status === "draft" || p.status === "approved"
    );
    if (waitingPosts.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-[14px] font-medium text-muted-foreground">All posts are in queue</p>
          <p className="mt-1 text-[12px] text-muted-foreground/70">Review and add posts from the Plan page</p>
        </div>
      );
    }
  }

  return (
    <div className="flex gap-5">
      <div className={cn("flex-1 space-y-6", selectedPost && "max-w-[calc(100%-340px)]")}>
        {nextSlot?.post && tab === "scheduled" && (
          <div className="rounded-2xl border border-green-200/60 bg-green-50/30 p-4">
            <p className="text-[10px] font-medium text-green-700 uppercase tracking-wider mb-2">
              Next up
            </p>
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-green-600 shrink-0" />
              {nextSlot.post.imageUrl && (
                <img
                  src={nextSlot.post.imageUrl}
                  alt=""
                  className="h-12 w-12 rounded-xl object-cover shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">
                  {formatDayLabel(nextSlot.date)} · {getTimeLabel(nextSlot.timeSlot)}
                </p>
                <p className="text-[12px] text-muted-foreground line-clamp-1 mt-0.5">
                  {nextSlot.post.caption}
                </p>
              </div>
            </div>
          </div>
        )}

        {grouped.map(({ date, slots: daySlots }) => {
          const visibleSlots =
            tab === "scheduled"
              ? daySlots
              : daySlots.filter((s) => s.post !== null);

          if (visibleSlots.length === 0) return null;

          return (
            <div key={date.toISOString()}>
              <p className="text-[12px] font-semibold text-muted-foreground mb-2">
                {formatDayLabel(date)}
              </p>
              <div className="space-y-2">
                {visibleSlots.map((slot, i) => {
                  const rawSlot = allSlots.find(
                    (s) => isSameDay(s.date, slot.date) && s.timeSlot === slot.timeSlot
                  );
                  const underlyingPost = rawSlot?.post;

                  return (
                    <div
                      key={`${date.toISOString()}-${slot.timeSlot}-${i}`}
                      className={cn(
                        "flex items-stretch gap-3 rounded-2xl border border-border/60 bg-card p-3 transition-colors",
                        slot.post && selectedPost?.id === slot.post.id && "ring-2 ring-primary/30",
                        !slot.post && "opacity-60"
                      )}
                    >
                      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-secondary/50 px-2 py-2">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground mb-1" />
                        <span className="text-[11px] font-semibold text-foreground">
                          {getTimeLabel(slot.timeSlot).replace(":00", "")}
                        </span>
                      </div>

                      {slot.post ? (
                        <>
                          <button
                            onClick={() => setSelectedPost(slot.post)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            {slot.post.imageUrl && (
                              <img
                                src={slot.post.imageUrl}
                                alt=""
                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-[12px] text-foreground line-clamp-2 leading-relaxed">
                                {slot.post.caption}
                              </p>
                            </div>
                          </button>

                          <div className="relative flex shrink-0 items-center gap-1">
                            <button
                              onClick={() => setSelectedPost(slot.post)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                setMenuPostId(
                                  menuPostId === slot.post!.id ? null : slot.post!.id
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </button>
                            {menuPostId === slot.post.id && (
                              <div className="absolute right-0 top-9 z-10 min-w-[140px] rounded-xl border border-border/60 bg-card py-1 shadow-lg">
                                <button
                                  onClick={() => {
                                    setSelectedPost(slot.post);
                                    setMenuPostId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-[12px] hover:bg-secondary/50"
                                >
                                  Edit
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-1 items-center px-2">
                          <p className="text-[12px] text-muted-foreground italic">
                            {emptySlotLabel(underlyingPost)}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {grouped.every((g) =>
          (tab === "scheduled" ? g.slots : g.slots.filter((s) => s.post)).length === 0
        ) && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-[14px] font-medium text-muted-foreground">Nothing here yet</p>
          </div>
        )}
      </div>

      {selectedPost && (
        <div className="w-[320px] shrink-0 space-y-3 animate-in slide-in-from-right-4 duration-200">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold">Post detail</p>
            <button
              onClick={() => setSelectedPost(null)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <PostPreview post={selectedPost} {...previewProps} />
          {selectedPost.status !== "published" && (
            <div className="pt-1">
              <PostActionDock
                post={selectedPost}
                brandId={brandId}
                onSuccess={() => setSelectedPost(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
