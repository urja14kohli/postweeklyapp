import { useState, useRef, useEffect } from "react";
import {
  RefreshCw,
  Loader2,
  Upload,
  ChevronDown,
  ImageIcon,
  Type,
  X,
} from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import type { RegenerateMode } from "@/hooks/use-brand-data";
import { useUpdatePost, useRegeneratePost, useActiveBrand } from "@/hooks/use-brand-data";
import { usePublishPost, useSocialStatus } from "@/hooks/useInstagramConnection";
import { formatScheduledForCopy, type BrandPostingTimes } from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const REGENERATE_LABELS: Record<
  RegenerateMode,
  { title: string; placeholder: string; icon: typeof Type }
> = {
  caption: {
    title: "New caption",
    placeholder: "Shorter, more playful. Mention the 7-fragrance set…",
    icon: Type,
  },
  image: {
    title: "New image",
    placeholder: "Dark moody background, gold accents, close-up…",
    icon: ImageIcon,
  },
  both: {
    title: "Recreate both",
    placeholder: "Warmer lifestyle shot. Caption about gifting…",
    icon: RefreshCw,
  },
};

interface PostActionDockProps {
  post: Post;
  brandId: string;
  caption?: string;
  brandTimes?: BrandPostingTimes;
  onSuccess?: () => void;
  onApproved?: () => void;
  hideSchedulingActions?: boolean;
  className?: string;
}

export default function PostActionDock({
  post,
  brandId,
  caption,
  brandTimes,
  onSuccess,
  onApproved,
  hideSchedulingActions,
  className,
}: PostActionDockProps) {
  const updatePost = useUpdatePost();
  const regeneratePost = useRegeneratePost();
  const publishPost = usePublishPost();
  const { brand } = useActiveBrand();
  const { data: socialStatus } = useSocialStatus(brandId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [optimisticQueued, setOptimisticQueued] = useState(false);
  const [promptMode, setPromptMode] = useState<RegenerateMode | null>(null);
  const [instructions, setInstructions] = useState("");
  const dockRef = useRef<HTMLDivElement>(null);

  const approved = post.status === "approved";
  const scheduled = post.status === "scheduled" || optimisticQueued;
  const published = post.status === "published";
  const igConnected = socialStatus?.instagram.connected;
  const slotCopy = formatScheduledForCopy(post, brandTimes ?? brand ?? undefined);
  const isAddingToQueue = updatePost.isPending && optimisticQueued;
  const isUnscheduling = updatePost.isPending && post.status === "scheduled";

  useEffect(() => {
    if (!menuOpen && !promptMode) return;

    function handlePointerDown(e: MouseEvent) {
      if (dockRef.current?.contains(e.target as Node)) return;
      if (regeneratePost.isPending) return;
      setMenuOpen(false);
      setPromptMode(null);
      setInstructions("");
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || regeneratePost.isPending) return;
      setMenuOpen(false);
      setPromptMode(null);
      setInstructions("");
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, promptMode, regeneratePost.isPending]);

  function handleApprove() {
    const data: { status: string; caption?: string } = { status: "approved" };
    if (caption !== undefined) data.caption = caption;
    updatePost.mutate(
      { postId: post.id, data },
      {
        onSuccess: () => {
          toast.success("Post approved");
          onApproved?.();
          onSuccess?.();
        },
      }
    );
  }

  function openPrompt(mode: RegenerateMode) {
    setMenuOpen(false);
    setPromptMode(mode);
    setInstructions("");
  }

  function closePrompt() {
    if (regeneratePost.isPending) return;
    setPromptMode(null);
    setInstructions("");
  }

  function handleRegenerate() {
    if (!promptMode) return;
    regeneratePost.mutate(
      { postId: post.id, mode: promptMode, instructions },
      {
        onSuccess: () => {
          setPromptMode(null);
          setInstructions("");
          onSuccess?.();
        },
      }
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

  function handleKeepReady() {
    updatePost.mutate(
      { postId: post.id, data: { status: "approved" } },
      {
        onSuccess: () => {
          toast.success("Removed from schedule — still ready on Plan");
          onSuccess?.();
        },
      }
    );
  }

  function handleMoveToDrafts() {
    updatePost.mutate(
      { postId: post.id, data: { status: "draft", park: true } },
      {
        onSuccess: () => {
          toast.success("Moved to drafts on Plan");
          onSuccess?.();
        },
      }
    );
  }

  if (published) {
    return null;
  }

  if (scheduled && post.status === "scheduled") {
    if (hideSchedulingActions) {
      return (
        <p className={cn("text-[12px] text-muted-foreground", className)}>
          Scheduled for posting on {slotCopy}
        </p>
      );
    }
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-[12px] text-muted-foreground">
          Scheduled for posting on {slotCopy}
        </p>
        <div className="flex flex-col gap-2">
          <button
            onClick={handlePostNow}
            disabled={publishPost.isPending || !post.imageUrl}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 py-2 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {publishPost.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <><Upload className="h-3 w-3" /> Post now</>
            )}
          </button>
          <div className="flex gap-2">
            <button
              onClick={handleMoveToDrafts}
              disabled={isUnscheduling}
              className="flex-1 rounded-xl border border-border/60 py-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40"
            >
              Move to drafts
            </button>
            <button
              onClick={handleKeepReady}
              disabled={isUnscheduling}
              className="flex-1 rounded-xl border border-border/60 py-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40"
            >
              {isUnscheduling ? "…" : "Keep ready"}
            </button>
          </div>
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
    if (hideSchedulingActions) {
      return (
        <p className={cn("text-[12px] text-muted-foreground", className)}>
          Scheduled for {slotCopy}
        </p>
      );
    }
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

  const promptCopy = promptMode ? REGENERATE_LABELS[promptMode] : null;
  const PromptIcon = promptCopy?.icon;

  return (
    <div ref={dockRef} className={cn("relative flex flex-col gap-2", className)}>
      {promptMode && promptCopy && PromptIcon && (
        <div className="absolute bottom-full left-0 right-0 z-40 mb-2 animate-in fade-in slide-in-from-bottom-1 duration-150">
          <div className="flex items-center gap-2 rounded-2xl border border-border/40 bg-card/95 px-2.5 py-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.1)] backdrop-blur-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary/80">
              <PromptIcon className="h-3 w-3 text-muted-foreground" />
            </span>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !regeneratePost.isPending) {
                  e.preventDefault();
                  handleRegenerate();
                }
              }}
              placeholder={promptCopy.placeholder}
              disabled={regeneratePost.isPending}
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-[11px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regeneratePost.isPending}
              className="shrink-0 rounded-full bg-foreground px-3 py-1 text-[10px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {regeneratePost.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                "Send"
              )}
            </button>
            <button
              type="button"
              onClick={closePrompt}
              disabled={regeneratePost.isPending}
              className="shrink-0 rounded-full p-1 text-muted-foreground/70 transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40"
              aria-label="Close"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <button
            onClick={() => {
              if (promptMode) return;
              setMenuOpen(!menuOpen);
            }}
            disabled={regeneratePost.isPending}
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-border/60 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
          >
            {regeneratePost.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <><RefreshCw className="h-3 w-3" /> Recreate <ChevronDown className="h-3 w-3" /></>
            )}
          </button>

          {menuOpen && !regeneratePost.isPending && !promptMode && (
            <div className="absolute bottom-full left-0 right-0 z-30 mb-1 rounded-xl border border-border/60 bg-card py-1 shadow-lg">
              <button
                onClick={() => openPrompt("caption")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <Type className="h-3 w-3 text-muted-foreground" /> New caption
              </button>
              <button
                onClick={() => openPrompt("image")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <ImageIcon className="h-3 w-3 text-muted-foreground" /> New image
              </button>
              <button
                onClick={() => openPrompt("both")}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <RefreshCw className="h-3 w-3 text-muted-foreground" /> Recreate both
              </button>
            </div>
          )}
        </div>
        <button
          onClick={handleApprove}
          disabled={updatePost.isPending || regeneratePost.isPending}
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
