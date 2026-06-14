import { CalendarPlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BatchGateModalProps {
  open: boolean;
  remainingDrafts: number;
  onClose: () => void;
}

export default function BatchGateModal({ open, remainingDrafts, onClose }: BatchGateModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-labelledby="batch-gate-title"
        className="relative w-full max-w-sm rounded-2xl border border-border/60 bg-card p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <h2 id="batch-gate-title" className="pr-8 text-[16px] font-semibold tracking-tight">
          Finish this batch first
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Approve or delete each post before generating your next batch.
        </p>
        <p className="mt-3 rounded-xl bg-secondary/60 px-3 py-2.5 text-[12px] text-foreground">
          <span className="font-semibold">{remainingDrafts}</span> post
          {remainingDrafts !== 1 ? "s" : ""} still need review — use{" "}
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 align-middle text-[11px] font-bold">
            ✓
          </span>{" "}
          to approve or{" "}
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-foreground/10 align-middle text-[11px] font-bold">
            ✗
          </span>{" "}
          to delete.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-foreground py-2.5 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

interface NextBatchButtonProps {
  onClick: () => void;
  pending?: boolean;
  className?: string;
}

export function NextBatchButton({ onClick, pending, className }: NextBatchButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={cn(
        "flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2.5 text-[13px] font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 disabled:opacity-40",
        className
      )}
    >
      {pending ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <CalendarPlus className="h-3 w-3" />
      )}
      Next batch
    </button>
  );
}
