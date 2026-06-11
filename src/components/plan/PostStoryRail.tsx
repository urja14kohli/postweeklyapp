import type { Post } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";

const CATEGORY_INITIALS: Record<string, string> = {
  product: "P",
  lifestyle: "L",
  feature: "F",
  social_proof: "S",
  brand_story: "B",
  offer: "O",
};

interface PostStoryRailProps {
  posts: Post[];
  activeIndex: number;
  onSelect: (index: number) => void;
  className?: string;
}

function ringClass(status: string, isActive: boolean): string {
  const base = isActive ? "scale-[1.08]" : "scale-100";
  switch (status) {
    case "published":
      return cn(base, "p-[2.5px] bg-border/60");
    case "scheduled":
      return cn(base, "p-[2.5px] bg-blue-500");
    case "approved":
      return cn(base, "p-[2.5px] bg-green-500");
    default:
      return cn(
        base,
        "p-[2.5px]",
        "bg-[conic-gradient(from_180deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888,#f09433)]"
      );
  }
}

export default function PostStoryRail({ posts, activeIndex, onSelect, className }: PostStoryRailProps) {
  return (
    <nav
      aria-label="Post navigation"
      className={cn("flex flex-col items-center gap-3", className)}
    >
      {posts.map((post, index) => {
        const isActive = index === activeIndex;
        const fallback = CATEGORY_INITIALS[post.category] || "?";

        return (
          <button
            key={post.id}
            onClick={() => onSelect(index)}
            aria-selected={isActive}
            aria-label={`Post ${index + 1} of ${posts.length}`}
            className={cn(
              "rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              ringClass(post.status, isActive),
              isActive && "p-[3px]"
            )}
          >
            <div className="h-11 w-11 overflow-hidden rounded-full bg-card ring-2 ring-background">
              {post.imageUrl ? (
                <img
                  src={`${post.imageUrl}${post.imageUrl.includes("?") ? "&" : "?"}v=${post.updatedAt}`}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-secondary text-[11px] font-semibold text-muted-foreground">
                  {fallback}
                </div>
              )}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
