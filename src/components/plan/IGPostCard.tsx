import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Check, RefreshCw, Loader2 } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useRewritePost } from "@/hooks/use-brand-data";
import { format, parseISO } from "date-fns";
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

interface IGPostCardProps {
  post: Post;
  brandName: string;
  brandInitial: string;
}

export default function IGPostCard({ post, brandName, brandInitial }: IGPostCardProps) {
  const updatePost = useUpdatePost();
  const rewritePost = useRewritePost();

  const approved = post.status === "approved";
  const dateLabel = format(parseISO(post.scheduledAt), "EEE, MMM d");
  const timeLabel = post.timeSlot === "evening" ? "7:00 PM" : "11:00 AM";

  function handleApprove() {
    updatePost.mutate(
      { postId: post.id, data: { status: "approved" } },
      { onSuccess: () => toast.success("Post approved") }
    );
  }

  function handleRewrite() {
    rewritePost.mutate(post.id);
  }

  return (
    <div className={cn(
      "overflow-hidden rounded-2xl border bg-card transition-all",
      approved ? "border-green-200" : "border-border/60"
    )}>
      {/* IG header */}
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-[10px] font-bold text-primary ring-2 ring-primary/20">
            {brandInitial}
          </div>
          <div>
            <p className="text-[12px] font-semibold leading-tight">{brandName}</p>
            <p className="text-[10px] text-muted-foreground">{dateLabel} · {timeLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[9px] font-medium text-muted-foreground uppercase tracking-wider">
            {CATEGORY_LABELS[post.category] || post.category}
          </span>
          {approved && (
            <span className="flex items-center gap-0.5 rounded-full bg-green-50 px-2 py-0.5 text-[9px] font-medium text-green-700">
              <Check className="h-2.5 w-2.5" /> Approved
            </span>
          )}
        </div>
      </div>

      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-secondary">
        {post.imageUrl ? (
          <img
            src={post.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
            No image
          </div>
        )}
      </div>

      {/* IG action bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <div className="flex items-center gap-4">
          <Heart className="h-5 w-5 text-foreground/70" />
          <MessageCircle className="h-5 w-5 text-foreground/70" />
          <Send className="h-5 w-5 text-foreground/70" />
        </div>
        <Bookmark className="h-5 w-5 text-foreground/70" />
      </div>

      {/* Caption */}
      <div className="px-3.5 pb-3">
        <p className="text-[12px] leading-relaxed">
          <span className="font-semibold">{brandName.toLowerCase().replace(/\s+/g, "")} </span>
          {post.caption}
        </p>
      </div>

      {/* Actions */}
      <div className="border-t border-border/40 px-3.5 py-2.5 flex gap-2">
        <button
          onClick={handleRewrite}
          disabled={rewritePost.isPending}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border/60 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
        >
          {rewritePost.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <><RefreshCw className="h-3 w-3" /> Rewrite</>
          )}
        </button>
        <button
          onClick={handleApprove}
          disabled={approved || updatePost.isPending}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-medium transition-all disabled:opacity-50",
            approved
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-foreground text-background hover:bg-foreground/90"
          )}
        >
          {updatePost.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : approved ? (
            <><Check className="h-3 w-3" /> Approved</>
          ) : (
            "Approve"
          )}
        </button>
      </div>
    </div>
  );
}
