import { Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface GenerateMoreButtonProps {
  onClick: () => void;
  pending?: boolean;
  className?: string;
}

export function GenerateMoreButton({ onClick, pending, className }: GenerateMoreButtonProps) {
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
        <Plus className="h-3 w-3" />
      )}
      Generate more
    </button>
  );
}

// Keep backward compat export in case anything still references it
/** @deprecated Use GenerateMoreButton */
export function NextBatchButton({ onClick, pending, className }: GenerateMoreButtonProps) {
  return <GenerateMoreButton onClick={onClick} pending={pending} className={className} />;
}

export default function BatchGateModal() {
  // No longer used — kept to avoid import errors elsewhere
  return null;
}
