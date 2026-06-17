import { useState, useEffect, useRef } from "react";
import { Loader2, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Uploading image…", duration: 8 },
  { label: "Processing…", duration: 12 },
  { label: "Going live…", duration: 5 },
];

const TOTAL_ESTIMATED = STEPS.reduce((s, step) => s + step.duration, 0);

interface PublishProgressTickerProps {
  isPublishing: boolean;
  className?: string;
  /** "inline" = single line for tight spaces, "block" = stacked for detail views */
  variant?: "inline" | "block";
  onRunInBackground?: () => void;
}

export default function PublishProgressTicker({
  isPublishing,
  className,
  variant = "inline",
  onRunInBackground,
}: PublishProgressTickerProps) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!isPublishing) {
      setElapsed(0);
      startRef.current = null;
      return;
    }

    startRef.current = Date.now();

    function tick() {
      if (!startRef.current) return;
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
      frameRef.current = requestAnimationFrame(tick);
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isPublishing]);

  if (!isPublishing) return null;

  // figure out which step we're on
  let accumulated = 0;
  let currentStepIndex = 0;
  for (let i = 0; i < STEPS.length; i++) {
    if (elapsed < accumulated + STEPS[i].duration) {
      currentStepIndex = i;
      break;
    }
    accumulated += STEPS[i].duration;
    if (i === STEPS.length - 1) currentStepIndex = i;
  }

  const currentStep = STEPS[currentStepIndex];
  const remaining = Math.max(0, TOTAL_ESTIMATED - elapsed);
  const progress = Math.min(elapsed / TOTAL_ESTIMATED, 0.95);

  const label = elapsed >= TOTAL_ESTIMATED ? "Almost there…" : currentStep.label;
  const timeText = remaining > 0 ? `~${remaining}s` : "any moment";

  if (variant === "inline") {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
        <span className="text-[11px] font-medium text-foreground/80">{label}</span>
        <span className="text-[10px] tabular-nums text-muted-foreground">{timeText}</span>
      </div>
    );
  }

  // block variant — has a progress bar
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
          <span className="text-[12px] font-semibold text-foreground">{label}</span>
        </div>
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">{timeText}</span>
      </div>

      {/* Progress track */}
      <div className="h-[3px] w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-foreground transition-[width] duration-1000 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Action Area */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          {STEPS.map((step, i) => (
            <div key={step.label} className="flex items-center gap-1">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-colors",
                  i < currentStepIndex
                    ? "bg-foreground"
                    : i === currentStepIndex
                      ? "bg-muted-foreground"
                      : "bg-border"
                )}
              />
              <span
                className={cn(
                  "text-[10px] transition-colors",
                  i <= currentStepIndex
                    ? "font-medium text-foreground/80"
                    : "text-muted-foreground/50"
                )}
              >
                {step.label.replace("…", "")}
              </span>
            </div>
          ))}
        </div>

        {onRunInBackground && (
          <button
            onClick={onRunInBackground}
            className="group flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            Run in background
            <ArrowUpRight className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />
          </button>
        )}
      </div>
    </div>
  );
}
