import { useState } from "react";
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  isSameDay,
  parseISO,
} from "date-fns";
import { Check, RefreshCw, Loader2, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Plan, Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useRewritePost } from "@/hooks/use-brand-data";
import { usePublishPost, useSocialStatus } from "@/hooks/useInstagramConnection";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const CATEGORY_LABELS: Record<string, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
  offer: "Offer",
};

interface PlanCalendarProps {
  plan: Plan;
}

export default function PlanCalendar({ plan }: PlanCalendarProps) {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const updatePost = useUpdatePost();
  const rewritePost = useRewritePost();
  const publishPost = usePublishPost();
  const { data: socialStatus } = useSocialStatus(plan.brandId);

  const start = startOfWeek(new Date(plan.startDate), { weekStartsOn: 1 });
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });

  function getPostsForDay(date: Date): Post[] {
    return plan.posts.filter((p) => isSameDay(parseISO(p.scheduledAt), date));
  }

  function openPost(post: Post) {
    setSelectedPost(post);
    setEditCaption(post.caption);
  }

  function handleApprove() {
    if (!selectedPost) return;
    updatePost.mutate(
      {
        postId: selectedPost.id,
        data: { caption: editCaption, status: "approved" },
      },
      { onSuccess: () => setSelectedPost(null) }
    );
  }

  function handleRewrite() {
    if (!selectedPost) return;
    rewritePost.mutate(selectedPost.id, {
      onSuccess: () => setSelectedPost(null),
    });
  }

  function handlePostNow() {
    if (!selectedPost) return;
    if (!socialStatus?.instagram.connected) {
      toast.error("Connect Instagram first", { description: "Go to Profile to connect your account." });
      return;
    }
    if (!selectedPost.imageUrl) {
      toast.error("This post has no image");
      return;
    }
    publishPost.mutate(selectedPost.id, {
      onSuccess: () => setSelectedPost(null),
    });
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border/60">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border/40 bg-secondary/30">
          {days.map((date) => (
            <div
              key={date.toISOString()}
              className="px-3 py-3 text-center"
            >
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {format(date, "EEE")}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-[13px] font-semibold",
                  isToday(date) ? "text-primary" : "text-foreground"
                )}
              >
                {format(date, "d")}
              </p>
            </div>
          ))}
        </div>

        {/* Day columns */}
        <div className="grid grid-cols-7 min-h-[400px]">
          {days.map((date) => {
            const postsForDay = getPostsForDay(date);
            const today = isToday(date);

            return (
              <div
                key={date.toISOString()}
                className={cn(
                  "border-r border-border/30 last:border-r-0 p-2",
                  today && "bg-primary/[0.02]"
                )}
              >
                {postsForDay.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="h-8 w-8 rounded-xl border border-dashed border-border/40" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {postsForDay.map((post) => (
                      <PostSlot
                        key={post.id}
                        post={post}
                        onClick={() => openPost(post)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Post detail dialog */}
      <Dialog
        open={!!selectedPost}
        onOpenChange={(open) => {
          if (!open) setSelectedPost(null);
        }}
      >
        {selectedPost && (
          <DialogContent className="max-w-sm p-0 overflow-hidden rounded-2xl border-0 shadow-2xl">
            {selectedPost.imageUrl && (
              <div className="overflow-hidden">
                <img
                  src={selectedPost.imageUrl}
                  alt=""
                  className="w-full aspect-square object-cover"
                />
              </div>
            )}

            <div className="px-5 pb-5 space-y-4">
              <DialogHeader className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-[15px] font-semibold">
                    {format(parseISO(selectedPost.scheduledAt), "EEEE, MMM d")}
                  </DialogTitle>
                  <span className="text-[11px] text-muted-foreground">
                    {selectedPost.timeSlot === "evening" ? "7:00 PM" : "11:00 AM"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {CATEGORY_LABELS[selectedPost.category] || selectedPost.category}
                  </span>
                  {selectedPost.product && (
                    <span className="text-[11px] text-muted-foreground">
                      {selectedPost.product.name}
                    </span>
                  )}
                </div>
              </DialogHeader>

              <div className="space-y-1.5">
                <textarea
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  rows={5}
                  className="w-full rounded-xl border border-border/60 bg-secondary/30 px-3.5 py-3 text-[13px] text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-foreground/10 transition-shadow"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleRewrite}
                  disabled={rewritePost.isPending}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border/60 py-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
                >
                  {rewritePost.isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <><RefreshCw className="h-3 w-3" /> Rewrite</>
                  )}
                </button>
                <button
                  onClick={handleApprove}
                  disabled={updatePost.isPending || selectedPost.status === "published"}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-medium transition-all disabled:opacity-50",
                    selectedPost.status === "approved" || selectedPost.status === "published"
                      ? "bg-green-500/10 text-green-700 border border-green-200"
                      : "bg-foreground text-background hover:bg-foreground/90"
                  )}
                >
                  {updatePost.isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : selectedPost.status === "approved" || selectedPost.status === "published" ? (
                    <><Check className="h-3 w-3" /> Approved</>
                  ) : (
                    "Approve"
                  )}
                </button>
              </div>

              {selectedPost.status === "approved" && (
                <button
                  onClick={handlePostNow}
                  disabled={publishPost.isPending || !selectedPost.imageUrl}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 py-2.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {publishPost.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <><Upload className="h-3.5 w-3.5" /> Post Now</>
                  )}
                </button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

// ─── Post slot card ─────────────────────────────────────────────────────────

function PostSlot({ post, onClick }: { post: Post; onClick: () => void }) {
  const approved = post.status === "approved";

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full overflow-hidden rounded-xl text-left transition-all hover:shadow-sm",
        approved
          ? "ring-1 ring-green-200 bg-green-50/30"
          : "ring-1 ring-border/40 bg-card hover:ring-border"
      )}
    >
      {post.imageUrl && (
        <div className="overflow-hidden">
          <img
            src={post.imageUrl}
            alt=""
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      )}
      <div className="px-2 py-2">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider">
            {CATEGORY_LABELS[post.category] || post.category}
          </span>
          {approved && (
            <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-500">
              <Check className="h-2 w-2 text-white" />
            </div>
          )}
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
          {post.caption}
        </p>
        <p className="mt-1 text-[9px] text-muted-foreground/60">
          {post.timeSlot === "evening" ? "7 PM" : "11 AM"}
        </p>
      </div>
    </button>
  );
}
