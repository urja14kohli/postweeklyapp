import { useState } from "react";
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  startOfMonth,
  endOfMonth,
  addDays,
} from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Batch, Post } from "@/hooks/use-brand-data";
import PostCard from "./PostCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useUpdatePost } from "@/hooks/use-brand-data";

const CATEGORY_LABELS: Record<string, string> = {
  product: "product highlight",
  lifestyle: "lifestyle",
  feature: "feature benefit",
  social_proof: "social proof",
  brand_story: "brand story",
};

const DAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface CalendarViewProps {
  batch: Batch;
}

export default function CalendarView({ batch }: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const updatePost = useUpdatePost();

  const weekStart = new Date(batch.weekStart);
  const days =
    viewMode === "week"
      ? eachDayOfInterval({
          start: startOfWeek(weekStart, { weekStartsOn: 1 }),
          end: endOfWeek(weekStart, { weekStartsOn: 1 }),
        })
      : (() => {
          const mStart = startOfMonth(weekStart);
          const mEnd = endOfMonth(weekStart);
          const calStart = startOfWeek(mStart, { weekStartsOn: 1 });
          const calEnd = endOfWeek(mEnd, { weekStartsOn: 1 });
          return eachDayOfInterval({ start: calStart, end: calEnd });
        })();

  const postsByDayOfWeek = new Map<number, Post>();
  batch.posts.forEach((p) => postsByDayOfWeek.set(p.dayOfWeek, p));

  const approvedCount = batch.posts.filter((p) => p.status === "approved").length;

  function getDayPost(date: Date): Post | undefined {
    const dow = date.getDay();
    const mappedDow = dow === 0 ? -1 : dow - 1;
    return postsByDayOfWeek.get(mappedDow);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
            <CalendarIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold">This Week</p>
            <p className="text-sm text-muted-foreground">
              {approvedCount} of {batch.posts.length} posts approved
            </p>
          </div>
        </div>

        <div className="flex items-center rounded-lg border border-border bg-card p-1">
          <button
            onClick={() => setViewMode("week")}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              viewMode === "week"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Week
          </button>
          <button
            onClick={() => setViewMode("month")}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              viewMode === "month"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Month
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-7 border-b border-border">
          {DAY_HEADERS.map((d) => (
            <div
              key={d}
              className="px-3 py-2 text-center text-xs font-semibold text-primary"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((date, idx) => {
            const post = getDayPost(date);
            const today = isToday(date);
            return (
              <div
                key={idx}
                className={`min-h-[160px] border-b border-r border-border p-2.5 last:border-r-0 ${
                  today ? "bg-secondary/30" : ""
                }`}
              >
                <div className="mb-2 flex items-center gap-1">
                  <span
                    className={`text-sm ${
                      today
                        ? "flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {format(date, "d")}
                  </span>
                </div>

                {post && (
                  <button
                    onClick={() => {
                      setSelectedPost(post);
                      setEditCaption(post.caption);
                    }}
                    className="w-full text-left"
                  >
                    {post.imageUrl && (
                      <div className="mb-1.5 overflow-hidden rounded-md">
                        <img
                          src={post.imageUrl}
                          alt=""
                          className="aspect-square w-full object-cover"
                        />
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {CATEGORY_LABELS[post.category] || post.category}
                    </p>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Dialog
        open={!!selectedPost}
        onOpenChange={(open) => {
          if (!open) setSelectedPost(null);
        }}
      >
        {selectedPost && (
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base">
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][selectedPost.dayOfWeek]} Post
              </DialogTitle>
            </DialogHeader>

            {selectedPost.imageUrl && (
              <div className="overflow-hidden rounded-lg">
                <img
                  src={selectedPost.imageUrl}
                  alt=""
                  className="w-full aspect-square object-cover"
                />
              </div>
            )}

            <Badge
              variant={selectedPost.category as any}
              className="w-fit text-xs"
            >
              {CATEGORY_LABELS[selectedPost.category] || selectedPost.category}
            </Badge>

            <div className="space-y-1.5">
              <p className="text-sm font-medium">Caption</p>
              <Textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                rows={4}
                className="resize-y text-sm"
              />
            </div>

            <Button
              className="w-full"
              onClick={() => {
                updatePost.mutate({
                  postId: selectedPost.id,
                  data: {
                    caption: editCaption,
                    status: "approved",
                  },
                });
                setSelectedPost(null);
              }}
            >
              <Check className="h-4 w-4" />
              Approve Post
            </Button>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
