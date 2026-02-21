import { useState, useEffect, useRef } from "react";
import { Zap, Loader2, Wand2, ImageIcon, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GenerateButtonProps {
  onGenerate: () => void;
  isLoading: boolean;
  className?: string;
}

const STEPS = [
  { icon: Wand2, label: "Preparing your content plan...", duration: 2 },
  { icon: FileText, label: "Writing captions with Grok AI...", duration: 8 },
  { icon: FileText, label: "Crafting Monday's caption...", duration: 5 },
  { icon: FileText, label: "Crafting Tuesday's caption...", duration: 5 },
  { icon: FileText, label: "Crafting Wednesday's caption...", duration: 4 },
  { icon: ImageIcon, label: "Generating Monday's image...", duration: 12 },
  { icon: ImageIcon, label: "Generating Tuesday's image...", duration: 12 },
  { icon: ImageIcon, label: "Generating Wednesday's image...", duration: 12 },
  { icon: ImageIcon, label: "Generating Thursday's image...", duration: 12 },
  { icon: ImageIcon, label: "Generating Friday's image...", duration: 10 },
  { icon: Check, label: "Almost there, finalizing...", duration: 5 },
];

const TOTAL_ESTIMATED = STEPS.reduce((sum, s) => sum + s.duration, 0);

export default function GenerateButton({
  onGenerate,
  isLoading,
  className,
}: GenerateButtonProps) {
  const [elapsed, setElapsed] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isLoading) {
      setElapsed(0);
      setStepIndex(0);
      intervalRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setElapsed(0);
      setStepIndex(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isLoading]);

  useEffect(() => {
    if (!isLoading) return;
    let cumulative = 0;
    for (let i = 0; i < STEPS.length; i++) {
      cumulative += STEPS[i].duration;
      if (elapsed < cumulative) {
        setStepIndex(i);
        return;
      }
    }
    setStepIndex(STEPS.length - 1);
  }, [elapsed, isLoading]);

  if (!isLoading) {
    return (
      <Button
        onClick={onGenerate}
        size="lg"
        className={cn("min-w-[200px]", className)}
      >
        <Zap className="h-4 w-4" /> Create posts
      </Button>
    );
  }

  const progress = Math.min((elapsed / TOTAL_ESTIMATED) * 100, 95);
  const remaining = Math.max(TOTAL_ESTIMATED - elapsed, 5);
  const step = STEPS[stepIndex];
  const StepIcon = step.icon;

  return (
    <div className={cn("w-full max-w-md space-y-4", className)}>
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/20">
            <Loader2 className="h-5 w-5 text-primary animate-spin" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">Generating your posts</p>
            <p className="text-xs text-muted-foreground">
              ~{remaining}s remaining
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center gap-2">
            <StepIcon className="h-3.5 w-3.5 text-primary shrink-0" />
            <p className="text-xs text-muted-foreground truncate">
              {step.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
