import { useEffect, useRef, useCallback } from "react";
import type { Post } from "@/hooks/use-brand-data";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import PostPreview from "./PostPreview";
import PostActionDock from "./PostActionDock";
import { cn } from "@/lib/utils";

const HINT_KEY = "postweekly_review_hint_seen";
const WHEEL_THRESHOLD = 140;
const WHEEL_COOLDOWN_MS = 650;
const WHEEL_IDLE_RESET_MS = 180;

interface PostStackProps {
  posts: Post[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
  brandName: string;
  brandInitial: string;
  brandId: string;
  onApproved?: (post: Post) => void;
  queuePanelOpen?: boolean;
}

export default function PostStack({
  posts,
  activeIndex,
  onIndexChange,
  brandName,
  brandInitial,
  brandId,
  onApproved,
  queuePanelOpen,
}: PostStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelAccumulator = useRef(0);
  const lastNavigateAt = useRef(0);
  const wheelIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showHint = !localStorage.getItem(HINT_KEY);
  const previewProps = {
    brandName,
    brandInitial,
    ...useIgPreviewIdentity(brandId, brandName, brandInitial),
  };

  const goNext = useCallback(() => {
    if (activeIndex < posts.length - 1) onIndexChange(activeIndex + 1);
  }, [activeIndex, posts.length, onIndexChange]);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) onIndexChange(activeIndex - 1);
  }, [activeIndex, onIndexChange]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        goNext();
        localStorage.setItem(HINT_KEY, "1");
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        goPrev();
        localStorage.setItem(HINT_KEY, "1");
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function normalizeWheelDelta(e: WheelEvent): number {
      if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) return e.deltaY * 16;
      if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) return e.deltaY * window.innerHeight;
      return e.deltaY;
    }

    function handleWheel(e: WheelEvent) {
      const delta = normalizeWheelDelta(e);
      wheelAccumulator.current += delta;

      if (wheelIdleTimer.current) clearTimeout(wheelIdleTimer.current);
      wheelIdleTimer.current = setTimeout(() => {
        wheelAccumulator.current = 0;
        wheelIdleTimer.current = null;
      }, WHEEL_IDLE_RESET_MS);

      const now = Date.now();
      if (now - lastNavigateAt.current < WHEEL_COOLDOWN_MS) {
        if (Math.abs(wheelAccumulator.current) > 20) e.preventDefault();
        return;
      }

      if (wheelAccumulator.current >= WHEEL_THRESHOLD) {
        e.preventDefault();
        goNext();
        wheelAccumulator.current = 0;
        lastNavigateAt.current = now;
        localStorage.setItem(HINT_KEY, "1");
      } else if (wheelAccumulator.current <= -WHEEL_THRESHOLD) {
        e.preventDefault();
        goPrev();
        wheelAccumulator.current = 0;
        lastNavigateAt.current = now;
        localStorage.setItem(HINT_KEY, "1");
      }
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
      if (wheelIdleTimer.current) clearTimeout(wheelIdleTimer.current);
    };
  }, [goNext, goPrev]);

  const activePost = posts[activeIndex];
  if (!activePost) return null;

  const peekIndices = [activeIndex + 1, activeIndex + 2].filter((i) => i < posts.length);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex h-full w-full flex-col",
        queuePanelOpen ? "items-start justify-start" : "flex-1 items-center"
      )}
    >
      <div
        className={cn("relative w-full", !queuePanelOpen && "max-w-md")}
        style={{ minHeight: queuePanelOpen ? undefined : 520 }}
      >
        {peekIndices
          .slice()
          .reverse()
          .map((peekIdx, reverseIdx) => {
            const depth = peekIndices.length - reverseIdx;
            return (
              <div
                key={posts[peekIdx].id}
                className="absolute inset-x-0 top-0 motion-reduce:transition-none transition-all duration-200 ease-out pointer-events-none"
                style={{
                  transform: `translateY(${depth * -10}px) scale(${1 - depth * 0.03})`,
                  opacity: 1 - depth * 0.15,
                  zIndex: 10 - depth,
                }}
              >
                <PostPreview
                  post={posts[peekIdx]}
                  {...previewProps}
                  className="shadow-sm"
                />
              </div>
            );
          })}

        <div className="relative z-20 motion-reduce:transition-none transition-all duration-200 ease-out">
          <PostPreview post={activePost} {...previewProps} />
          {activePost.status !== "published" && (
            <div className="pt-3">
              <PostActionDock
                post={activePost}
                brandId={brandId}
                onApproved={() => onApproved?.(activePost)}
                hideSchedulingActions={queuePanelOpen}
              />
            </div>
          )}
        </div>
      </div>

      {showHint && posts.length > 1 && (
        <p className="mt-4 text-[11px] text-muted-foreground/60 animate-in fade-in duration-500">
          ↑↓ to browse posts
        </p>
      )}
    </div>
  );
}
