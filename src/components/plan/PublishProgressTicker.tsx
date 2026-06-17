import { useState, useEffect, useRef } from "react";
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
}

export default function PublishProgressTicker({
  isPublishing,
  className,
  variant = "inline",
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

  // If it's taking longer than estimated, just pulse on the last step
  const label = elapsed >= TOTAL_ESTIMATED ? "Almost there…" : currentStep.label;
  const timeText = remaining > 0 ? `~${remaining}s` : "any moment";

  if (variant === "inline") {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        {/* Animated dot */}
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
        </span>
        <span className="text-[11px] font-medium text-foreground/80">{label}</span>
        <span className="text-[10px] tabular-nums text-muted-foreground">{timeText}</span>
      </div>
    );
  }

  // block variant — has a progress bar
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
          </span>
          <span className="text-[12px] font-medium text-foreground/90">{label}</span>
        </div>
        <span className="text-[10px] tabular-nums text-muted-foreground">{timeText}</span>
      </div>

      {/* Progress track */}
      <div className="h-[3px] w-full overflow-hidden rounded-full bg-secondary/60">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-[width] duration-1000 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-3">
        {STEPS.map((step, i) => (
          <div key={step.label} className="flex items-center gap-1">
            <span
              className={cn(
                "h-1 w-1 rounded-full transition-colors",
                i < currentStepIndex
                  ? "bg-emerald-500"
                  : i === currentStepIndex
                    ? "bg-purple-500"
                    : "bg-border"
              )}
            />
            <span
              className={cn(
                "text-[9px] transition-colors",
                i <= currentStepIndex
                  ? "font-medium text-foreground/70"
                  : "text-muted-foreground/50"
              )}
            >
              {step.label.replace("…", "")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
