import { useEffect, useRef, useCallback } from "react";
import type { Post } from "@/hooks/use-brand-data";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import PostPreview from "./PostPreview";
import PostActionDock from "./PostActionDock";
import { cn } from "@/lib/utils";

const HINT_KEY = "postweekly_review_hint_seen";

interface PostStackProps {
  posts: Post[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
  brandName: string;
  brandInitial: string;
  brandId: string;
}

export default function PostStack({
  posts,
  activeIndex,
  onIndexChange,
  brandName,
  brandInitial,
  brandId,
}: PostStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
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

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (wheelTimeout.current) return;
      wheelTimeout.current = setTimeout(() => {
        wheelTimeout.current = null;
      }, 200);

      if (e.deltaY > 0) goNext();
      else if (e.deltaY < 0) goPrev();
      localStorage.setItem(HINT_KEY, "1");
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [goNext, goPrev]);

  const activePost = posts[activeIndex];
  if (!activePost) return null;

  const peekIndices = [activeIndex + 1, activeIndex + 2].filter((i) => i < posts.length);

  return (
    <div ref={containerRef} className="flex flex-1 flex-col items-center">
      <div className="relative w-full max-w-md" style={{ minHeight: 520 }}>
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
              <PostActionDock post={activePost} brandId={brandId} />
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
