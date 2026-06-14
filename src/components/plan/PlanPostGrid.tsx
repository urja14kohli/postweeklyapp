import { Loader2, Check, X, ExternalLink, MoreHorizontal } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useDeletePost } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PreviewIdentity {
  brandName: string;
  brandInitial: string;
  profilePictureUrl?: string | null;
  igUsername?: string | null;
}

interface PlanPostGridProps {
  posts: Post[];
  preview: PreviewIdentity;
  onApproved: (post: Post) => void;
  onOpenSchedule: (post: Post) => void;
  onDiscarded?: (postId: string) => void;
  hideStatusPills?: boolean;
}

// ─── Status ────────────────────────────────────────────────────────────────

type StatusKey = "review" | "approved" | "queued" | "posted" | "saved";

function getStatus(post: Post): StatusKey {
  if (post.status === "published") return "posted";
  if (post.status === "scheduled") return "queued";
  if (post.status === "approved") return "approved";
  if (post.parkedAt) return "saved";
  return "review";
}

const STATUS_CONFIG: Record<StatusKey, { label: string; dot: string; pill: string; text: string }> = {
  review:   { label: "Review",    dot: "bg-amber-500", pill: "bg-amber-500/10", text: "text-amber-700 dark:text-amber-500" },
  approved: { label: "Approved",  dot: "bg-emerald-500", pill: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-500" },
  queued:   { label: "Scheduled", dot: "bg-blue-500", pill: "bg-blue-500/10", text: "text-blue-700 dark:text-blue-500" },
  posted:   { label: "Posted",    dot: "bg-emerald-500", pill: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-500" },
  saved:    { label: "Saved",     dot: "bg-muted-foreground/50", pill: "bg-secondary", text: "text-muted-foreground" },
};

// ─── Card ──────────────────────────────────────────────────────────────────

interface PlanPostCardProps {
  post: Post;
  index: number;
  preview: PreviewIdentity;
  onApproved: (post: Post) => void;
  onOpenSchedule: (post: Post) => void;
  onDiscarded?: (postId: string) => void;
  hideStatusPills?: boolean;
}

function PlanPostCard({
  post,
  index,
  preview,
  onApproved,
  onOpenSchedule,
  onDiscarded,
  hideStatusPills,
}: PlanPostCardProps) {
  const updatePost = useUpdatePost();
  const deletePost = useDeletePost();
  const status = getStatus(post);
  const config = STATUS_CONFIG[status];
  const isDraft = status === "review";
  const isPosted = status === "posted";
  const isPending = updatePost.isPending || deletePost.isPending;

  const displayName = preview.igUsername || preview.brandName;

  function handleDiscard(e: React.MouseEvent) {
    e.stopPropagation();
    deletePost.mutate(post.id, {
      onSuccess: () => {
        toast.success("Post discarded");
        onDiscarded?.(post.id);
      },
    });
  }

  function handleApprove(e: React.MouseEvent) {
    e.stopPropagation();
    updatePost.mutate(
      { postId: post.id, data: { status: "approved" } },
      {
        onSuccess: () => {
          toast.success("Post approved");
          onApproved(post);
        },
      }
    );
  }

  function handleCardClick() {
    if (isPosted && post.instagramPermalink) {
      window.open(post.instagramPermalink, "_blank", "noopener");
      return;
    }
    if (!isPosted) onOpenSchedule(post);
  }

  // Caption — truncate to ~100 chars for the card
  const captionPreview =
    post.caption.length > 120 ? post.caption.slice(0, 120).trim() + "…" : post.caption;

  return (
    <article
      onClick={handleCardClick}
      className={cn(
        "group relative cursor-pointer",
        "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div
        className={cn(
          "overflow-hidden rounded-2xl border border-border/50 bg-card transition-all duration-300",
          "hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] hover:-translate-y-0.5",
          "hover:border-border/80"
        )}
      >
        {/* ── Card header ──────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {/* Brand */}
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="h-5 w-5 shrink-0 overflow-hidden rounded-full">
                {preview.profilePictureUrl ? (
                  <img
                    src={preview.profilePictureUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-secondary text-[8px] font-bold text-muted-foreground">
                    {preview.brandInitial}
                  </div>
                )}
              </div>
              <span className="truncate text-[11px] font-semibold text-foreground/80">
                {displayName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Status pill (only shown when not hidden) */}
            {!hideStatusPills && (
              <div className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-0.5", config.pill)}>
                <span className={cn("text-[10px] font-bold tracking-wide", config.text)}>
                  {config.label}
                </span>
              </div>
            )}
            {!isPosted && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpenSchedule(post); }}
                className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground/40 transition-colors hover:bg-secondary hover:text-foreground"
                aria-label="More"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ── Image ────────────────────────────────────────────────── */}
        <div className="relative aspect-square overflow-hidden bg-secondary">
          {post.imageUrl ? (
            <img
              src={`${post.imageUrl}${post.imageUrl.includes("?") ? "&" : "?"}v=${post.updatedAt}`}
              alt=""
              className={cn(
                "h-full w-full object-cover transition-all duration-500",
                isPosted && "saturate-[0.85]",
                "group-hover:scale-[1.02]"
              )}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground/40">
              No image
            </div>
          )}

          {/* ── Hover actions for drafts ───────────────────────────── */}
          {isDraft && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-2 bg-gradient-to-t from-black/50 to-transparent pb-4 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={isPending}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/60 disabled:opacity-40"
                aria-label="Delete"
              >
                {deletePost.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <X className="h-4 w-4" strokeWidth={2} />
                )}
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={isPending}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/95 text-emerald-600 shadow-lg backdrop-blur-md transition-all hover:scale-105 disabled:opacity-40"
                aria-label="Approve"
              >
                {updatePost.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                )}
              </button>
            </div>
          )}

          {/* ── Hover overlay for posted ───────────────────────────── */}
          {isPosted && post.instagramPermalink && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-300 group-hover:pointer-events-auto group-hover:bg-black/30">
              <a
                href={post.instagramPermalink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-4 py-2 text-[11px] font-semibold text-white opacity-0 shadow-xl transition-all duration-200 hover:scale-105 group-hover:opacity-100"
              >
                <ExternalLink className="h-3 w-3" />
                View on Instagram
              </a>
            </div>
          )}
        </div>

        {/* ── Caption preview ──────────────────────────────────────── */}
        <div className="px-3.5 pb-3.5 pt-3">
          <p className="text-[12px] leading-[1.55] text-foreground/80">
            {captionPreview}
          </p>
        </div>
      </div>
    </article>
  );
}

// ─── Grid ──────────────────────────────────────────────────────────────────

export default function PlanPostGrid({
  posts,
  preview,
  onApproved,
  onOpenSchedule,
  onDiscarded,
  hideStatusPills,
}: PlanPostGridProps) {
  if (posts.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, index) => (
        <PlanPostCard
          key={post.id}
          post={post}
          index={index}
          preview={preview}
          onApproved={onApproved}
          onOpenSchedule={onOpenSchedule}
          onDiscarded={onDiscarded}
          hideStatusPills={hideStatusPills}
        />
      ))}
    </div>
  );
}
