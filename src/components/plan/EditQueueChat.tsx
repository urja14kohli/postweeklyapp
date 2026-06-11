import { useState, useEffect, useRef } from "react";
import { Loader2, Send, Pencil, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Brand, ParsedPostingSchedule } from "@/hooks/use-brand-data";
import { useParsePostingSchedule } from "@/hooks/use-brand-data";
import { api } from "@/lib/api";
import { FREQUENCY_LABELS } from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function toTimeValue(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

interface EditQueueChatProps {
  brand: Brand;
  open: boolean;
  onClose: () => void;
  /** popover = absolute dropdown; inline = stacked in parent flow */
  anchor?: "popover" | "inline";
  /** Where the popover opens relative to its anchor */
  placement?: "above" | "below";
  className?: string;
  popoverClassName?: string;
}

export default function EditQueueChat({
  brand,
  open,
  onClose,
  anchor = "popover",
  placement = "below",
  className,
  popoverClassName,
}: EditQueueChatProps) {
  const qc = useQueryClient();
  const parseSchedule = useParsePostingSchedule(brand.id);
  const containerRef = useRef<HTMLDivElement>(null);

  const [chatPrompt, setChatPrompt] = useState("");
  const [pendingApply, setPendingApply] = useState<ParsedPostingSchedule | null>(null);

  const saveRhythm = useMutation({
    mutationFn: (data: Partial<Brand>) => api.patch<Brand>(`/api/brands/${brand.id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Queue updated");
      onClose();
      setChatPrompt("");
      setPendingApply(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current?.contains(e.target as Node)) return;
      if (saveRhythm.isPending || parseSchedule.isPending) return;
      onClose();
      setChatPrompt("");
      setPendingApply(null);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saveRhythm.isPending && !parseSchedule.isPending) {
        onClose();
        setChatPrompt("");
        setPendingApply(null);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, saveRhythm.isPending, parseSchedule.isPending, onClose]);

  useEffect(() => {
    if (!open) {
      setChatPrompt("");
      setPendingApply(null);
    }
  }, [open]);

  function handleChatSend() {
    if (!chatPrompt.trim()) return;
    parseSchedule.mutate(chatPrompt.trim(), {
      onSuccess: (parsed) => setPendingApply(parsed),
    });
  }

  function applyParsed() {
    if (!pendingApply) return;
    saveRhythm.mutate({
      postingFrequency: pendingApply.frequency,
      postingMorningHour: pendingApply.postingMorningHour,
      postingMorningMinute: pendingApply.postingMorningMinute,
      postingEveningHour: pendingApply.postingEveningHour ?? brand.postingEveningHour ?? 19,
      postingEveningMinute: pendingApply.postingEveningMinute ?? brand.postingEveningMinute ?? 0,
    } as Partial<Brand>);
    setPendingApply(null);
  }

  if (!open) return null;

  const chatBody = (
    <div ref={containerRef} className={cn(anchor === "inline" && className)}>
      {pendingApply && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl border border-border/50 bg-card px-3 py-2 shadow-lg">
          <p className="text-[11px] leading-snug">
            Apply{" "}
            <span className="font-semibold">
              {FREQUENCY_LABELS[pendingApply.frequency]} ·{" "}
              {toTimeValue(pendingApply.postingMorningHour, pendingApply.postingMorningMinute)}
            </span>
            ?
          </p>
          <div className="flex shrink-0 gap-1">
            <button
              onClick={() => setPendingApply(null)}
              className="rounded-full px-2 py-1 text-[10px] text-muted-foreground hover:bg-secondary"
            >
              No
            </button>
            <button
              onClick={applyParsed}
              className="rounded-full bg-foreground px-2.5 py-1 text-[10px] font-medium text-background"
            >
              Yes
            </button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 rounded-2xl border border-border/50 bg-card px-3 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
        <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={chatPrompt}
          onChange={(e) => setChatPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !parseSchedule.isPending) {
              e.preventDefault();
              handleChatSend();
            }
          }}
          placeholder="Once daily at 4 AM, Mon–Fri at 2 PM…"
          disabled={parseSchedule.isPending}
          autoFocus
          className="min-w-0 flex-1 bg-transparent text-[12px] placeholder:text-muted-foreground/50 focus:outline-none"
        />
        <button
          onClick={handleChatSend}
          disabled={parseSchedule.isPending || !chatPrompt.trim()}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-40"
        >
          {parseSchedule.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Send className="h-3 w-3" />
          )}
        </button>
        <button
          onClick={() => {
            onClose();
            setChatPrompt("");
            setPendingApply(null);
          }}
          className="rounded-full p-1 text-muted-foreground hover:bg-secondary"
          aria-label="Close"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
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

interface EditQueueButtonProps {
  open: boolean;
  onToggle: () => void;
  className?: string;
  compact?: boolean;
}

interface EditQueueIconButtonProps {
  open: boolean;
  onToggle: () => void;
  className?: string;
}

export function EditQueueIconButton({ open, onToggle, className }: EditQueueIconButtonProps) {
  return (
    <button
      onClick={onToggle}
      title="Edit queue"
      className={cn(
        "group relative flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
        open && "bg-secondary text-foreground",
        className
      )}
      aria-label="Edit queue"
    >
      <Pencil className="h-3.5 w-3.5" />
      <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
        Edit queue
      </span>
    </button>
  );
}

export function EditQueueButton({ open, onToggle, className, compact }: EditQueueButtonProps) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "flex items-center gap-1 transition-all",
        compact
          ? cn(
              "text-[10px] font-medium text-muted-foreground hover:text-foreground",
              open && "text-foreground"
            )
          : cn(
              "gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold",
              open
                ? "border-foreground bg-foreground text-background"
                : "border-border/60 text-foreground hover:bg-secondary/50"
            ),
        className
      )}
    >
      <Pencil className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
      Edit queue
    </button>
  );
}
