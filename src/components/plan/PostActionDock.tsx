import { useState } from "react";
import {
  RefreshCw,
  Loader2,
  Upload,
  ChevronDown,
  ImageIcon,
  Type,
} from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useRegeneratePost } from "@/hooks/use-brand-data";
import { usePublishPost, useSocialStatus } from "@/hooks/useInstagramConnection";
import { formatScheduledForCopy } from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PostActionDockProps {
  post: Post;
  brandId: string;
  caption?: string;
  onSuccess?: () => void;
  className?: string;
}

export default function PostActionDock({
  post,
  brandId,
  caption,
  onSuccess,
  className,
}: PostActionDockProps) {
  const updatePost = useUpdatePost();
  const regeneratePost = useRegeneratePost();
  const publishPost = usePublishPost();
  const { data: socialStatus } = useSocialStatus(brandId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [optimisticQueued, setOptimisticQueued] = useState(false);

  const approved = post.status === "approved";
  const scheduled = post.status === "scheduled" || optimisticQueued;
  const published = post.status === "published";
  const igConnected = socialStatus?.instagram.connected;
  const slotCopy = formatScheduledForCopy(post);
  const isAddingToQueue = updatePost.isPending && optimisticQueued;
  const isRemoving = updatePost.isPending && !optimisticQueued && post.status === "scheduled";

  function handleApprove() {
    const data: { status: string; caption?: string } = { status: "approved" };
    if (caption !== undefined) data.caption = caption;
    updatePost.mutate(
      { postId: post.id, data },
      {
        onSuccess: () => {
          toast.success("Post approved");
          onSuccess?.();
        },
      }
    );
  }

  function handleRegenerate(mode: "caption" | "image" | "both") {
    setMenuOpen(false);
    regeneratePost.mutate(
      { postId: post.id, mode },
      { onSuccess }
    );
  }

  function handleAddToQueue() {
    setOptimisticQueued(true);
    updatePost.mutate(
      { postId: post.id, data: { status: "scheduled" } },
      {
        onSuccess: () => {
          setOptimisticQueued(false);
          onSuccess?.();
        },
        onError: () => setOptimisticQueued(false),
      }
    );
  }

  function handlePostNow() {
    if (!igConnected) {
      toast.error("Connect Instagram first", { description: "Go to Profile to connect your account." });
      return;
    }
    if (!post.imageUrl) {
      toast.error("This post has no image");
      return;
    }
    publishPost.mutate(post.id, { onSuccess });
  }

  function handleRemoveFromQueue() {
    updatePost.mutate(
      { postId: post.id, data: { status: "approved" } },
      {
        onSuccess: () => {
          toast.success("Removed from queue");
          onSuccess?.();
        },
      }
    );
  }

  if (published) {
    return null;
  }

  if (scheduled && post.status === "scheduled") {
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-[12px] text-muted-foreground">
          Scheduled for posting on {slotCopy}
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={handlePostNow}
            disabled={publishPost.isPending || !post.imageUrl}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-3.5 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {publishPost.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <><Upload className="h-3 w-3" /> Post now</>
            )}
          </button>
          <button
            onClick={handleRemoveFromQueue}
            disabled={updatePost.isPending}
            className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline disabled:opacity-40"
          >
            {isRemoving ? "Removing…" : "Remove"}
          </button>
        </div>
      </div>
    );
  }

  if (isAddingToQueue) {
    return (
      <div className={cn(className)}>
        <p className="text-[12px] text-muted-foreground">Scheduling…</p>
      </div>
    );
  }

  if (approved) {
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-[12px] text-muted-foreground">
          Scheduled for {slotCopy}
        </p>
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={handleAddToQueue}
            disabled={updatePost.isPending}
            className="rounded-full border border-foreground/80 px-3.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40"
          >
            Add to queue
          </button>
          <button
            onClick={handlePostNow}
            disabled={publishPost.isPending || !post.imageUrl}
            className="flex items-center gap-1 rounded-full border border-border/60 px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40"
          >
            {publishPost.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <><Upload className="h-3 w-3" /> Post now</>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            disabled={regeneratePost.isPending}
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-border/60 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
          >
            {regeneratePost.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <><RefreshCw className="h-3 w-3" /> Recreate <ChevronDown className="h-3 w-3" /></>
            )}
          </button>
          {menuOpen && (
            <div className="absolute bottom-full left-0 right-0 z-30 mb-1 rounded-xl border border-border/60 bg-card py-1 shadow-lg">
              <button
                onClick={() => handleRegenerate("caption")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <Type className="h-3 w-3 text-muted-foreground" /> New caption
              </button>
              <button
                onClick={() => handleRegenerate("image")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <ImageIcon className="h-3 w-3 text-muted-foreground" /> New image
              </button>
              <button
                onClick={() => handleRegenerate("both")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <RefreshCw className="h-3 w-3 text-muted-foreground" /> Recreate both
              </button>
            </div>
          )}
        </div>
        <button
          onClick={handleApprove}
          disabled={updatePost.isPending}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-foreground py-2 text-[11px] font-medium text-background transition-all hover:bg-foreground/90 disabled:opacity-50"
        >
          {updatePost.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            "Approve"
          )}
        </button>
      </div>
    </div>
  );
}
