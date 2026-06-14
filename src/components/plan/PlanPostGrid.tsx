import { useState } from "react";
import { Loader2, Check, X } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useDeletePost } from "@/hooks/use-brand-data";
import { useShortestColumnMasonry } from "@/hooks/useShortestColumnMasonry";
import PostPreview from "./PostPreview";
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
}

type PostBadge = "Draft" | "Approved" | "Queued" | "Posted";

function getPostBadge(post: Post): PostBadge {
  if (post.status === "published") return "Posted";
  if (post.status === "scheduled") return "Queued";
  if (post.status === "approved") return "Approved";
  return "Draft";
}

const BADGE_STYLES: Record<PostBadge, string> = {
  Draft: "bg-foreground/85 text-background",
  Approved: "bg-primary/90 text-primary-foreground",
  Queued: "bg-[#4F46E5]/90 text-white",
  Posted: "bg-muted-foreground/75 text-white",
};

function canReview(post: Post): boolean {
  return post.status === "draft" && !post.parkedAt;
}

function canOpenSchedule(post: Post): boolean {
  return post.status === "approved" || post.status === "scheduled";
}

function HoverIconButton({
  label,
  onClick,
  disabled,
  variant,
  children,
}: {
  label: string;
  onClick: (e: React.MouseEvent) => void;
  disabled?: boolean;
  variant: "approve" | "delete";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "group/btn relative flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all disabled:opacity-40",
        variant === "approve"
          ? "border-white/50 bg-white/95 text-emerald-600 shadow-md hover:scale-105 hover:bg-white"
          : "border-white/40 bg-black/40 text-white hover:bg-black/55"
      )}
    >
      {children}
      <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 shadow-sm transition-opacity group-hover/btn:opacity-100">
        {label}
      </span>
    </button>
  );
}

interface PlanPostCardProps {
  post: Post;
  index: number;
  preview: PreviewIdentity;
  onApproved: (post: Post) => void;
  onOpenSchedule: (post: Post) => void;
  onDiscarded?: (postId: string) => void;
  onImageLoad?: () => void;
}

function PlanPostCard({
  post,
  index,
  preview,
  onApproved,
  onOpenSchedule,
  onDiscarded,
  onImageLoad,
}: PlanPostCardProps) {
  const updatePost = useUpdatePost();
  const deletePost = useDeletePost();
  const badge = getPostBadge(post);
  const isDraft = canReview(post);
  const isSchedulable = canOpenSchedule(post);
  const isPosted = post.status === "published";
  const isPending = updatePost.isPending || deletePost.isPending;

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
    if (isSchedulable) onOpenSchedule(post);
  }

  return (
    <article
      onClick={handleCardClick}
      className={cn(
        "group relative",
        "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500",
        isSchedulable && !isPosted && "cursor-pointer",
        isPosted && "opacity-55"
      )}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl transition-all duration-300",
          isDraft && "ring-1 ring-primary/15",
          !isPosted && "group-hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] group-hover:-translate-y-0.5"
        )}
      >
        <PostPreview
          post={post}
          brandName={preview.brandName}
          brandInitial={preview.brandInitial}
          profilePictureUrl={preview.profilePictureUrl}
          igUsername={preview.igUsername}
          className="border-border/40 shadow-none"
          onImageLoad={onImageLoad}
        />

        <span
          className={cn(
            "absolute left-3 top-3 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md",
            BADGE_STYLES[badge]
          )}
        >
          {badge}
        </span>

        {isDraft && (
          <div className="absolute right-3 top-3 z-30 flex items-center gap-1.5">
            <HoverIconButton
              label="Delete"
              variant="delete"
              onClick={handleDiscard}
              disabled={isPending}
            >
              {deletePost.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <X className="h-4 w-4" strokeWidth={2.5} />
              )}
            </HoverIconButton>
            <HoverIconButton
              label="Approve"
              variant="approve"
              onClick={handleApprove}
              disabled={isPending}
            >
              {updatePost.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" strokeWidth={2.5} />
              )}
            </HoverIconButton>
          </div>
        )}
      </div>
    </article>
  );
}

export default function PlanPostGrid({
  posts,
  preview,
  onApproved,
  onOpenSchedule,
  onDiscarded,
}: PlanPostGridProps) {
  const { containerRef, columns, columnCount, setMeasureRef, relayout } = useShortestColumnMasonry(posts);

  if (posts.length === 0) return null;

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden">
      <div
        className="pointer-events-none absolute left-0 top-0 -z-10 h-0 overflow-hidden opacity-0"
        aria-hidden
        style={{ width: `calc((100% - ${(columnCount - 1) * 24}px) / ${columnCount})` }}
      >
        {posts.map((post) => (
          <div key={`measure-${post.id}`} ref={setMeasureRef(post.id)} className="mb-6">
            <PostPreview
              post={post}
              brandName={preview.brandName}
              brandInitial={preview.brandInitial}
              profilePictureUrl={preview.profilePictureUrl}
              igUsername={preview.igUsername}
              className="border-border/40 shadow-none"
              onImageLoad={relayout}
            />
          </div>
        ))}
      </div>

      <div className="flex items-start gap-6">
        {columns.map((col, colIndex) => (
          <div key={colIndex} className="flex min-w-0 flex-1 flex-col gap-6">
            {col.map((post, rowIndex) => (
              <PlanPostCard
                key={post.id}
                post={post}
                index={colIndex * 3 + rowIndex}
                preview={preview}
                onApproved={onApproved}
                onOpenSchedule={onOpenSchedule}
                onDiscarded={onDiscarded}
                onImageLoad={relayout}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
