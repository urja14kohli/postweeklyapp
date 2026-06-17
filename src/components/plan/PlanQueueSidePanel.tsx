import { useMemo, useRef, useEffect, useState, useCallback, type CSSProperties } from "react";
import { parseISO, isSameDay } from "date-fns";
import { X, Loader2, Upload, CheckCircle2 } from "lucide-react";
import type { Brand, Plan, Post } from "@/hooks/use-brand-data";
import { useUpdatePost } from "@/hooks/use-brand-data";
import { usePublishPost, useSocialStatus } from "@/hooks/useInstagramConnection";
import {
  buildSlotsForHorizon,
  formatQueueDayLabel,
  getBrandPostingTimes,
  getTimeLabel,
  groupSlotsByDay,
  type SlotEntry,
} from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import EditQueueChat, { EditQueueIconButton } from "./EditQueueChat";
import InstagramPostedBanner from "./InstagramPostedBanner";
import PublishProgressTicker from "./PublishProgressTicker";

interface PlanQueueSidePanelProps {
  plans: Plan[];
  brand: Brand;
  focusPost: Post;
  onClose: () => void;
  onQueueSuccess?: () => void;
  style?: CSSProperties;
  className?: string;
}

function slotKey(slot: SlotEntry): string {
  return `${slot.date.toISOString()}-${slot.timeSlot}`;
}

function slotHasPost(slot: SlotEntry): Post | null {
  const post = slot.post;
  if (!post) return null;
  if (
    post.status === "approved" ||
    post.status === "scheduled" ||
    post.status === "published"
  ) {
    return post;
  }
  return null;
}

function isSlotSelectable(slot: SlotEntry, focusPost: Post): boolean {
  const post = slotHasPost(slot);
  return !post || post.id === focusPost.id;
}

function findSlotForPost(slots: SlotEntry[], post: Post): SlotEntry | null {
  return (
    slots.find(
      (s) =>
        s.post?.id === post.id ||
        (isSameDay(s.date, parseISO(post.scheduledAt)) && s.timeSlot === post.timeSlot)
    ) ?? null
  );
}

function formatScheduleFooter(date: Date, timeSlot: string, brand: Brand): string {
  const times = getBrandPostingTimes(brand);
  const time = getTimeLabel(timeSlot, times).replace(":00", "");
  return `${formatQueueDayLabel(date)} · ${time}`;
}

export default function PlanQueueSidePanel({
  plans,
  brand,
  focusPost,
  onClose,
  onQueueSuccess,
  style,
  className,
}: PlanQueueSidePanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [editOpen, setEditOpen] = useState(false);

  const updatePost = useUpdatePost();
  const publishPost = usePublishPost();
  const { data: socialStatus } = useSocialStatus(brand.id);

  const brandTimes = getBrandPostingTimes(brand);
  const igConnected = socialStatus?.instagram.connected;

  const slots = useMemo(
    () => buildSlotsForHorizon(brand, plans, 42),
    [brand, plans]
  );
  const grouped = useMemo(() => groupSlotsByDay(slots), [slots]);

  const initialSlot = useMemo(() => findSlotForPost(slots, focusPost), [slots, focusPost]);

  const [selectedKey, setSelectedKey] = useState<string | null>(
    () => (initialSlot ? slotKey(initialSlot) : null)
  );

  useEffect(() => {
    const slot = findSlotForPost(slots, focusPost);
    if (slot) setSelectedKey(slotKey(slot));
  }, [focusPost.id, slots]);

  const selectedSlot = useMemo(
    () => slots.find((s) => slotKey(s) === selectedKey) ?? null,
    [slots, selectedKey]
  );

  const footerCopy = selectedSlot
    ? formatScheduleFooter(selectedSlot.date, selectedSlot.timeSlot, brand)
    : formatScheduleFooter(parseISO(focusPost.scheduledAt), focusPost.timeSlot, brand);

  const assignmentChanged =
    selectedSlot !== null &&
    (!isSameDay(selectedSlot.date, parseISO(focusPost.scheduledAt)) ||
      selectedSlot.timeSlot !== focusPost.timeSlot);

  const canAddToQueue =
    selectedSlot !== null &&
    isSlotSelectable(selectedSlot, focusPost) &&
    (focusPost.status === "approved" || focusPost.status === "scheduled") &&
    (focusPost.status === "approved" || assignmentChanged);

  const isPublished = focusPost.status === "published";

  useEffect(() => {
    const el = selectedRef.current;
    if (!el) return;
    const timer = setTimeout(() => {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 80);
    return () => clearTimeout(timer);
  }, [selectedKey, focusPost.id]);

  const handleSelectSlot = useCallback(
    (slot: SlotEntry) => {
      if (!isSlotSelectable(slot, focusPost)) return;
      setSelectedKey(slotKey(slot));
    },
    [focusPost]
  );

  function handleAddToQueue() {
    if (!selectedSlot || !canAddToQueue) return;
    updatePost.mutate(
      {
        postId: focusPost.id,
        data: {
          status: "scheduled",
          scheduledAt: selectedSlot.date.toISOString(),
          timeSlot: selectedSlot.timeSlot,
        },
      },
      {
        onSuccess: () => {
          toast.success(assignmentChanged ? "Schedule updated" : "Added to queue");
          onQueueSuccess?.();
        },
      }
    );
  }

  function handlePostNow() {
    if (!igConnected) {
      toast.error("Connect Instagram first", {
        description: "Go to Profile to connect your account.",
      });
      return;
    }
    if (!focusPost.imageUrl) {
      toast.error("This post has no image");
      return;
    }
    publishPost.mutate(focusPost.id, { onSuccess: onQueueSuccess });
  }

  return (
    <aside
      style={style}
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-background",
        className
      )}
    >
      <div ref={headerRef} className="relative shrink-0 space-y-2.5 border-b border-border/40 px-4 py-3">
        <EditQueueChat
          brand={brand}
          open={editOpen}
          onClose={() => setEditOpen(false)}
          anchor="popover"
          placement="below"
          popoverClassName="left-0 right-0 w-[min(100vw-3rem,360px)]"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="shrink-0 text-[12px] font-semibold tracking-tight text-foreground">Queue</p>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
            {!isPublished && (
              <>
                <button
                  onClick={handleAddToQueue}
                  disabled={!canAddToQueue || updatePost.isPending}
                  className="shrink-0 rounded-lg bg-foreground px-3 py-1.5 text-[10px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {updatePost.isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    "Add to queue"
                  )}
                </button>
                {publishPost.isPending ? (
                  <PublishProgressTicker isPublishing variant="inline" onRunInBackground={onClose} />
                ) : (
                  <button
                    onClick={handlePostNow}
                    disabled={!focusPost.imageUrl}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40"
                  >
                    <Upload className="h-3 w-3" />
                    Post now
                  </button>
                )}
              </>
            )}
            {isPublished && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Posted
              </span>
            )}
            <EditQueueIconButton open={editOpen} onToggle={() => setEditOpen(!editOpen)} />
            <button
              onClick={onClose}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Close queue"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {grouped.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted-foreground">No upcoming slots</p>
        ) : (
          <div className="space-y-5">
            {grouped.map(({ date, slots: daySlots }) => (
              <section key={date.toISOString()}>
                <h3 className="mb-2.5 text-[12px] font-semibold leading-none tracking-tight text-foreground">
                  {formatQueueDayLabel(date)}
                </h3>
                <div className="space-y-2">
                  {daySlots.map((slot) => {
                    const post = slotHasPost(slot);
                    const key = slotKey(slot);
                    const isSelected = selectedKey === key;
                    const selectable = isSlotSelectable(slot, focusPost);
                    const timeLabel = getTimeLabel(slot.timeSlot, brandTimes).replace(":00", "");

                    return (
                      <button
                        key={key}
                        ref={isSelected ? selectedRef : undefined}
                        type="button"
                        onClick={() => handleSelectSlot(slot)}
                        disabled={!selectable}
                        className={cn(
                          "w-full rounded-xl border px-4 py-2.5 text-[13px] font-medium tracking-tight transition-all",
                          post ? "text-left" : "text-center tabular-nums",
                          isSelected
                            ? "border-[#2b6fd4] bg-background text-foreground shadow-[0_0_0_1px_#2b6fd4]"
                            : post
                              ? "border-border/40 bg-secondary/30 text-muted-foreground"
                              : "border-border/30 bg-secondary/20 text-muted-foreground hover:border-border/60 hover:bg-secondary/40",
                          !selectable && "cursor-not-allowed opacity-40"
                        )}
                      >
                        {post ? (
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="w-11 shrink-0 tabular-nums">{timeLabel}</span>
                            {post.imageUrl ? (
                              <img
                                src={`${post.imageUrl}${post.imageUrl.includes("?") ? "&" : "?"}v=${post.updatedAt}`}
                                alt=""
                                className="h-7 w-7 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-[9px] text-muted-foreground">
                                —
                              </span>
                            )}
                            <span className="min-w-0 flex-1 truncate text-[11px] font-normal">
                              {post.caption}
                            </span>
                            {post.status === "published" && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                          </span>
                        ) : (
                          timeLabel
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border/40 bg-background px-4 py-3">
        {isPublished ? (
          <InstagramPostedBanner post={focusPost} compact />
        ) : (
          <p className="text-[11px] leading-snug text-muted-foreground">
            Schedule at{" "}
            <span className="font-medium text-foreground">{footerCopy}</span>
          </p>
        )}
      </div>
    </aside>
  );
}
