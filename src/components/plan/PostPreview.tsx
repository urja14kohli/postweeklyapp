import { Heart, MessageCircle, Send, Bookmark } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";

interface PostPreviewProps {
  post: Post;
  brandName: string;
  brandInitial: string;
  profilePictureUrl?: string | null;
  igUsername?: string | null;
  headerName?: string;
  captionHandle?: string;
  className?: string;
  onImageLoad?: () => void;
  /** Fits inside a fixed-height panel — image scales down instead of forcing a square */
  compact?: boolean;
}

export default function PostPreview({
  post,
  brandName,
  brandInitial,
  profilePictureUrl,
  igUsername,
  headerName,
  captionHandle,
  className,
  onImageLoad,
  compact = false,
}: PostPreviewProps) {
  const approved = post.status === "approved";
  const scheduled = post.status === "scheduled";
  const published = post.status === "published";

  const displayHeader = headerName ?? (igUsername ? igUsername : brandName);
  const displayHandle = captionHandle ?? (igUsername ? igUsername : brandName.toLowerCase().replace(/\s+/g, ""));

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-card transition-all",
        compact && "flex h-full min-h-0 w-full flex-col",
        published ? "border-pink-200/60" : scheduled ? "border-blue-200/60" : approved ? "border-green-200" : "border-border/60",
        className
      )}
    >
      <div className={cn("flex items-center px-3.5 py-2.5", compact && "shrink-0")}>
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-border/40">
            {profilePictureUrl ? (
              <img
                src={profilePictureUrl}
                alt={igUsername || brandName}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5 text-[10px] font-bold text-primary">
                {brandInitial}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className={cn("truncate font-semibold leading-tight", compact ? "text-[13px]" : "text-[12px]")}>
              {displayHeader}
            </p>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "relative overflow-hidden bg-secondary",
          compact ? "min-h-0 w-full flex-1 basis-0" : "aspect-square"
        )}
      >
        {post.imageUrl ? (
          <img
            src={`${post.imageUrl}${post.imageUrl.includes("?") ? "&" : "?"}v=${post.updatedAt}`}
            alt=""
            className="h-full w-full object-cover"
            onLoad={onImageLoad}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
            No image
          </div>
        )}
      </div>

      <div className={cn("flex items-center justify-between px-3.5 py-2.5", compact && "shrink-0")}>
        <div className="flex items-center gap-4">
          <Heart className="h-5 w-5 text-foreground/70" />
          <MessageCircle className="h-5 w-5 text-foreground/70" />
          <Send className="h-5 w-5 text-foreground/70" />
        </div>
        <Bookmark className="h-5 w-5 text-foreground/70" />
      </div>

      <div
        className={cn(
          "px-3.5 pb-3.5",
          compact && "max-h-[34%] shrink-0 overflow-y-auto overscroll-contain pt-0.5"
        )}
      >
        <p className={cn("leading-relaxed", compact ? "text-[14px] leading-[1.45]" : "text-[12px]")}>
          <span className="font-semibold">{displayHandle} </span>
          {post.caption}
        </p>
      </div>
    </div>
  );
}
