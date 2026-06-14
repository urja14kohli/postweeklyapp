import { useState, useEffect, useCallback } from "react";
import { Heart, MessageCircle, Send, Bookmark, Loader2, Trash2 } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useDeletePost } from "@/hooks/use-brand-data";
import EditPostChat, { EditPostIconButton } from "./EditPostChat";
import InstagramPostedBanner from "./InstagramPostedBanner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PlanPostDetailProps {
  post: Post;
  brandName: string;
  brandInitial: string;
  profilePictureUrl?: string | null;
  igUsername?: string | null;
  className?: string;
  onDiscarded?: () => void;
}

export default function PlanPostDetail({
  post,
  brandName,
  brandInitial,
  profilePictureUrl,
  igUsername,
  className,
  onDiscarded,
}: PlanPostDetailProps) {
  const updatePost = useUpdatePost();
  const deletePost = useDeletePost();
  const [caption, setCaption] = useState(post.caption);
  const [editOpen, setEditOpen] = useState(false);

  const displayHeader = igUsername ? igUsername : brandName;
  const displayHandle = igUsername ? igUsername : brandName.toLowerCase().replace(/\s+/g, "");
  const canDiscard = post.status === "draft" || post.status === "approved";
  const isSaving = updatePost.isPending;

  useEffect(() => {
    setCaption(post.caption);
  }, [post.id, post.caption]);

  const saveCaption = useCallback(() => {
    const trimmed = caption.trim();
    if (!trimmed || trimmed === post.caption) return;
    updatePost.mutate(
      { postId: post.id, data: { caption: trimmed } },
      {
        onSuccess: () => toast.success("Caption saved"),
        onError: () => setCaption(post.caption),
      }
    );
  }, [caption, post.caption, post.id, updatePost]);

  function handleDiscard() {
    if (!canDiscard) return;
    deletePost.mutate(post.id, {
      onSuccess: () => {
        toast.success("Post discarded");
        onDiscarded?.();
      },
    });
  }

  const approved = post.status === "approved";
  const scheduled = post.status === "scheduled";
  const published = post.status === "published";

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border bg-card",
        published ? "border-pink-200/60" : scheduled ? "border-blue-200/60" : approved ? "border-green-200" : "border-border/60",
        className
      )}
    >
      <div className="relative shrink-0 px-3.5 py-2.5">
        <EditPostChat
          postId={post.id}
          open={editOpen}
          onClose={() => setEditOpen(false)}
          anchor="popover"
          placement="below"
          popoverClassName="left-0 right-0"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-border/40">
              {profilePictureUrl ? (
                <img
                  src={profilePictureUrl}
                  alt={igUsername || brandName}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5 text-[10px] font-bold text-primary">
                  {brandInitial}
                </div>
              )}
            </div>
            <p className="truncate text-[13px] font-semibold leading-tight">{displayHeader}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {canDiscard && (
              <button
                type="button"
                onClick={handleDiscard}
                disabled={deletePost.isPending}
                title="Discard post"
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                aria-label="Discard post"
              >
                {deletePost.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <EditPostIconButton
              open={editOpen}
              onToggle={() => setEditOpen(!editOpen)}
              disabled={published}
            />
          </div>
        </div>
      </div>

      <div className="relative min-h-0 w-full flex-1 basis-0 overflow-hidden bg-secondary">
        {post.imageUrl ? (
          <img
            src={`${post.imageUrl}${post.imageUrl.includes("?") ? "&" : "?"}v=${post.updatedAt}`}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
            No image
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between px-3.5 py-2.5">
        <div className="flex items-center gap-4">
          <Heart className="h-5 w-5 text-foreground/70" />
          <MessageCircle className="h-5 w-5 text-foreground/70" />
          <Send className="h-5 w-5 text-foreground/70" />
        </div>
        <Bookmark className="h-5 w-5 text-foreground/70" />
      </div>

      <div className="max-h-[34%] shrink-0 overflow-y-auto overscroll-contain px-3.5 pb-3.5 pt-0.5">
        {published && (
          <div className="mb-3">
            <InstagramPostedBanner post={post} />
          </div>
        )}
        <div className="relative">
          <span className="text-[14px] font-semibold leading-[1.45]">{displayHandle} </span>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onBlur={saveCaption}
            disabled={published || isSaving}
            rows={4}
            placeholder="Write your caption…"
            className={cn(
              "mt-0.5 w-full resize-none bg-transparent text-[14px] leading-[1.45] text-foreground placeholder:text-muted-foreground/50 focus:outline-none",
              (published || isSaving) && "opacity-60"
            )}
          />
          {isSaving && (
            <Loader2 className="absolute bottom-1 right-0 h-3.5 w-3.5 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>
    </div>
  );
}
