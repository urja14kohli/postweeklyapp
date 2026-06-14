import { useState, useEffect, useRef } from "react";
import { Loader2, Send, Pencil, X } from "lucide-react";
import type { RegenerateMode } from "@/hooks/use-brand-data";
import { useRegeneratePost } from "@/hooks/use-brand-data";
import { REGENERATE_LABELS, REGENERATE_MODES } from "./regenerate-labels";
import { cn } from "@/lib/utils";

interface EditPostChatProps {
  postId: string;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  anchor?: "popover" | "inline";
  placement?: "above" | "below";
  className?: string;
  popoverClassName?: string;
}

export default function EditPostChat({
  postId,
  open,
  onClose,
  onSuccess,
  anchor = "popover",
  placement = "below",
  className,
  popoverClassName,
}: EditPostChatProps) {
  const regeneratePost = useRegeneratePost();
  const containerRef = useRef<HTMLDivElement>(null);
  const [promptMode, setPromptMode] = useState<RegenerateMode | null>(null);
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current?.contains(e.target as Node)) return;
      if (regeneratePost.isPending) return;
      onClose();
      setPromptMode(null);
      setInstructions("");
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !regeneratePost.isPending) {
        onClose();
        setPromptMode(null);
        setInstructions("");
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, regeneratePost.isPending, onClose]);

  useEffect(() => {
    if (!open) {
      setPromptMode(null);
      setInstructions("");
    }
  }, [open]);

  function handleSend() {
    if (!promptMode) return;
    regeneratePost.mutate(
      { postId, mode: promptMode, instructions },
      {
        onSuccess: () => {
          setPromptMode(null);
          setInstructions("");
          onClose();
          onSuccess?.();
        },
      }
    );
  }

  if (!open) return null;

  const promptCopy = promptMode ? REGENERATE_LABELS[promptMode] : null;
  const PromptIcon = promptCopy?.icon;

  const chatBody = (
    <div ref={containerRef} className={cn(anchor === "inline" && className)}>
      {!promptMode ? (
        <div className="rounded-2xl border border-border/50 bg-card py-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
          {REGENERATE_MODES.map((mode) => {
            const { title, icon: Icon } = REGENERATE_LABELS[mode];
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setPromptMode(mode);
                  setInstructions("");
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-secondary/50"
              >
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                {title}
              </button>
            );
          })}
        </div>
      ) : (
        promptCopy &&
        PromptIcon && (
          <div className="flex items-center gap-2 rounded-2xl border border-border/50 bg-card px-3 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary/80">
              <PromptIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </span>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !regeneratePost.isPending) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={promptCopy.placeholder}
              disabled={regeneratePost.isPending}
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-[12px] placeholder:text-muted-foreground/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={regeneratePost.isPending}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-40"
            >
              {regeneratePost.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Send className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (regeneratePost.isPending) return;
                setPromptMode(null);
                setInstructions("");
              }}
              disabled={regeneratePost.isPending}
              className="rounded-full p-1 text-muted-foreground hover:bg-secondary disabled:opacity-40"
              aria-label="Back"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )
      )}
    </div>
  );

  if (anchor === "inline") {
    return chatBody;
  }

  return (
    <div
      className={cn(
        "absolute left-0 right-0 z-30 animate-in fade-in duration-150",
        placement === "above"
          ? "bottom-full mb-2 slide-in-from-bottom-1"
          : "top-full mt-2 slide-in-from-top-1",
        popoverClassName
      )}
    >
      {chatBody}
    </div>
  );
}

interface EditPostIconButtonProps {
  open: boolean;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
}

export function EditPostIconButton({ open, onToggle, disabled, className }: EditPostIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      title="Edit post"
      className={cn(
        "group relative flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40",
        open && "bg-secondary text-foreground",
        className
      )}
      aria-label="Edit post"
    >
      <Pencil className="h-3.5 w-3.5" />
      <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
        Edit post
      </span>
    </button>
  );
}
