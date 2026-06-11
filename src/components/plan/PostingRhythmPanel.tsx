import { useState } from "react";
import { format } from "date-fns";
import { Clock, ImageIcon } from "lucide-react";
import type { Brand, Post } from "@/hooks/use-brand-data";
import {
  formatRhythmSummary,
  formatScheduledForCopy,
  getTimeLabel,
  getUpcomingSlots,
  groupSlotsByDay,
  formatQueueDayLabel,
  type SlotEntry,
} from "@/utils/schedule";
import { cn } from "@/lib/utils";
import EditQueueChat, { EditQueueButton } from "./EditQueueChat";

interface PostingRhythmPanelProps {
  brand: Brand;
  nextScheduled: Post | null;
  slots: SlotEntry[];
}

export default function PostingRhythmPanel({
  brand,
  nextScheduled,
  slots,
}: PostingRhythmPanelProps) {
  const [editOpen, setEditOpen] = useState(false);

  const upcoming = getUpcomingSlots(slots, 24);
  const grouped = groupSlotsByDay(upcoming);
  const rhythmLine = formatRhythmSummary(brand);

  function isNextSlot(slot: SlotEntry): boolean {
    if (!nextScheduled) return false;
    const post = slot.post;
    return post?.id === nextScheduled.id;
  }

  function slotPost(slot: SlotEntry): Post | null {
    const post = slot.post;
    if (!post) return null;
    if (post.status === "scheduled" || post.status === "published") return post;
    return null;
  }

  return (
    <div className="relative w-full">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            Posting rhythm
          </p>
          <p className="mt-1 text-[15px] font-semibold tracking-tight">{rhythmLine}</p>
        </div>
        <div className="relative shrink-0">
          <EditQueueChat
            brand={brand}
            open={editOpen}
            onClose={() => setEditOpen(false)}
            anchor="popover"
            popoverClassName="right-0 left-auto w-[min(100vw-3rem,340px)]"
          />
          <EditQueueButton open={editOpen} onToggle={() => setEditOpen(!editOpen)} />
        </div>
      </div>

      {/* Next up strip — full width */}
      {nextScheduled && (
        <div className="mb-6 flex w-full items-center gap-4 rounded-2xl bg-foreground px-5 py-4 text-background">
          <Clock className="h-5 w-5 shrink-0 opacity-70" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium uppercase tracking-wider opacity-60">Next up</p>
            <p className="truncate text-[14px] font-semibold">
              {formatScheduledForCopy(nextScheduled, brand)}
            </p>
          </div>
          {nextScheduled.imageUrl && (
            <img
              src={`${nextScheduled.imageUrl}?v=${nextScheduled.updatedAt}`}
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-white/20"
            />
          )}
        </div>
      )}

      {/* Slot timeline */}
      <div className="space-y-6">
        {grouped.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-muted-foreground">
            No upcoming slots — edit queue to set your rhythm
          </p>
        ) : (
          grouped.map(({ date, slots: daySlots }) => (
            <div key={date.toISOString()}>
              <p className="mb-2.5 text-[12px] font-semibold text-foreground/80">
                {formatQueueDayLabel(date)}
                <span className="ml-2 font-normal text-muted-foreground">
                  {format(date, "MMM d")}
                </span>
              </p>
              <div className="space-y-2">
                {daySlots.map((slot, i) => {
                  const post = slotPost(slot);
                  const isNext = isNextSlot(slot);
                  const timeLabel = getTimeLabel(slot.timeSlot, brand);

                  return (
                    <div
                      key={`${slot.date.toISOString()}-${slot.timeSlot}-${i}`}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors",
                        isNext
                          ? "border-foreground/30 bg-foreground/[0.03] ring-1 ring-foreground/10"
                          : post
                            ? "border-border/40 bg-card"
                            : "border-border/30 bg-secondary/30"
                      )}
                    >
                      <span
                        className={cn(
                          "w-16 shrink-0 text-[12px] font-semibold tabular-nums",
                          isNext ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {timeLabel.replace(":00", "")}
                      </span>

                      {post ? (
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {post.imageUrl ? (
                            <img
                              src={`${post.imageUrl}?v=${post.updatedAt}`}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
                              <ImageIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <p className="min-w-0 flex-1 truncate text-[12px] text-foreground/80">
                            {post.caption}
                          </p>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
                              post.status === "published"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-blue-100 text-blue-700"
                            )}
                          >
                            {post.status === "published" ? "Posted" : "Scheduled"}
                          </span>
                        </div>
                      ) : (
                        <p className="flex-1 text-[12px] italic text-muted-foreground/60">
                          Open slot — approve a post on Plan to fill
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
