import { useState, useRef, useEffect } from "react";
import { Loader2, RefreshCw, X } from "lucide-react";
import type { RegenerateMode } from "@/hooks/use-brand-data";
import { useRegeneratePost } from "@/hooks/use-brand-data";
import { REGENERATE_LABELS, REGENERATE_MODES } from "./regenerate-labels";
import { cn } from "@/lib/utils";

interface RegeneratePopoverProps {
  postId: string;
  onSuccess?: () => void;
  triggerClassName?: string;
  menuPlacement?: "above" | "below";
  compact?: boolean;
}

export default function RegeneratePopover({
  postId,
  onSuccess,
  triggerClassName,
  menuPlacement = "above",
  compact,
}: RegeneratePopoverProps) {
  const regeneratePost = useRegeneratePost();
  const containerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [promptMode, setPromptMode] = useState<RegenerateMode | null>(null);
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    if (!menuOpen && !promptMode) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current?.contains(e.target as Node)) return;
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
      { postId, mode: promptMode, instructions },
      {
        onSuccess: () => {
          setPromptMode(null);
          setInstructions("");
          setMenuOpen(false);
          onSuccess?.();
        },
      }
    );
  }

  const promptCopy = promptMode ? REGENERATE_LABELS[promptMode] : null;
  const PromptIcon = promptCopy?.icon;
  const menuPosition =
    menuPlacement === "above" ? "bottom-full mb-1" : "top-full mt-1";
  const promptPosition =
    menuPlacement === "above" ? "bottom-full mb-2" : "top-full mt-2";

  return (
    <div ref={containerRef} className="relative">
      {promptMode && promptCopy && PromptIcon && (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 animate-in fade-in slide-in-from-bottom-1 duration-150",
            promptPosition
          )}
        >
          <div className="flex items-center gap-2 rounded-2xl border border-border/40 bg-card/95 px-2.5 py-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.12)] backdrop-blur-sm">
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

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (promptMode) return;
          setMenuOpen(!menuOpen);
        }}
        disabled={regeneratePost.isPending}
        className={cn(
          compact
            ? "rounded-full border border-white/40 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:opacity-40"
            : "flex w-full items-center justify-center gap-1 rounded-xl border border-border/60 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 disabled:opacity-40",
          triggerClassName
        )}
      >
        {regeneratePost.isPending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <>
            <RefreshCw className="h-3 w-3" />
            {!compact && " Recreate"}
          </>
        )}
      </button>

      {menuOpen && !regeneratePost.isPending && !promptMode && (
        <div
          className={cn(
            "absolute left-0 right-0 z-40 min-w-[140px] rounded-xl border border-border/60 bg-card py-1 shadow-lg",
            menuPosition
          )}
        >
          {REGENERATE_MODES.map((mode) => {
            const { title, icon: Icon } = REGENERATE_LABELS[mode];
            return (
              <button
                key={mode}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openPrompt(mode);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-secondary/50"
              >
                <Icon className="h-3 w-3 text-muted-foreground" />
                {title}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
