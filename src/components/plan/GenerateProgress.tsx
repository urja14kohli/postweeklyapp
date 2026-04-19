import { useState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

const STEPS = [
  { label: "Building your content plan", duration: 3 },
  { label: "Writing captions", duration: 10 },
  { label: "Generating images", duration: 50 },
  { label: "Placing posts on calendar", duration: 5 },
  { label: "Finishing up", duration: 5 },
];

const TOTAL_ESTIMATED = STEPS.reduce((sum, s) => sum + s.duration, 0);

export default function GenerateProgress() {
  const [elapsed, setElapsed] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    let cumulative = 0;
    for (let i = 0; i < STEPS.length; i++) {
      cumulative += STEPS[i].duration;
      if (elapsed < cumulative) {
        setStepIndex(i);
        return;
      }
    }
    setStepIndex(STEPS.length - 1);
  }, [elapsed]);

  const progress = Math.min((elapsed / TOTAL_ESTIMATED) * 100, 95);
  const step = STEPS[stepIndex];

  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="w-full max-w-xs space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
            <Loader2 className="h-5 w-5 text-foreground animate-spin" />
          </div>
          <div>
            <p className="text-[15px] font-semibold">Creating your plan</p>
            <p className="text-[12px] text-muted-foreground mt-1">
              This takes about a minute
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-foreground transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground text-center">
            {step.label}
          </p>
        </div>
      </div>
    </div>
  );
}
