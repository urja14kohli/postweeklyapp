import { Loader2, Sparkles, CalendarCheck } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost } from "@/hooks/use-brand-data";
import { useShortestColumnMasonry } from "@/hooks/useShortestColumnMasonry";
import PostPreview from "./PostPreview";
import RegeneratePopover from "./RegeneratePopover";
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
  onOpenQueue: (post: Post) => void;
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

function canApprove(post: Post): boolean {
  return post.status === "draft" && !post.parkedAt;
}

function canSchedule(post: Post): boolean {
  return post.status === "approved" || post.status === "scheduled";
}

interface PlanPostCardProps {
  post: Post;
  index: number;
  preview: PreviewIdentity;
  onApproved: (post: Post) => void;
  onOpenQueue: (post: Post) => void;
  onImageLoad?: () => void;
}

function PlanPostCard({
  post,
  index,
  preview,
  onApproved,
  onOpenQueue,
  onImageLoad,
}: PlanPostCardProps) {
  const updatePost = useUpdatePost();
  const badge = getPostBadge(post);
  const isDraft = canApprove(post);
  const isSchedulable = canSchedule(post);
  const isPosted = post.status === "published";
  const isPending = updatePost.isPending;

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

  function handleSchedule(e: React.MouseEvent) {
    e.stopPropagation();
    onOpenQueue(post);
  }

  function handleCardClick() {
    if (isSchedulable) onOpenQueue(post);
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

        {!isPosted && (
          <div
            className={cn(
              "pointer-events-none absolute inset-0 z-20 rounded-2xl bg-gradient-to-t from-black/55 via-black/10 to-transparent",
              "opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            )}
          />
        )}

        {isDraft && (
          <div className="absolute bottom-3 right-3 z-30 flex items-center gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 translate-y-1">
            <div onClick={(e) => e.stopPropagation()} className="pointer-events-auto">
              <RegeneratePopover postId={post.id} compact menuPlacement="above" />
            </div>
            <button
              type="button"
              onClick={handleApprove}
              disabled={isPending}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground shadow-[0_4px_24px_hsl(14_90%_58%/0.5)] transition-all hover:scale-[1.03] hover:brightness-105 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Approve
                </>
              )}
            </button>
          </div>
        )}

        {post.status === "approved" && (
          <div className="absolute bottom-3 right-3 z-30 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 translate-y-1">
            <button
              type="button"
              onClick={handleSchedule}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground shadow-[0_4px_24px_hsl(14_90%_58%/0.5)] transition-all hover:scale-[1.03] hover:brightness-105"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Schedule
            </button>
          </div>
        )}

        {post.status === "scheduled" && (
          <div className="absolute bottom-3 right-3 z-30 opacity-0 transition-all duration-300 group-hover:opacity-100">
            <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-foreground shadow-md">
              View queue
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export default function PlanPostGrid({ posts, preview, onApproved, onOpenQueue }: PlanPostGridProps) {
  const { containerRef, columns, columnCount, setMeasureRef, relayout } = useShortestColumnMasonry(posts);

  if (posts.length === 0) return null;

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden">
      {/* Hidden measure row — clipped so stacked previews don't extend page scroll */}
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
                onOpenQueue={onOpenQueue}
                onImageLoad={relayout}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
