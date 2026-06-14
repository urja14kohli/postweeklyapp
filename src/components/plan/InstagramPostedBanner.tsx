import { CheckCircle2, ExternalLink } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Post } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";

interface InstagramPostedBannerProps {
  post: Post;
  className?: string;
  compact?: boolean;
}

export default function InstagramPostedBanner({
  post,
  className,
  compact,
}: InstagramPostedBannerProps) {
  const when = post.publishedAt
    ? format(parseISO(post.publishedAt), "MMM d · h:mm a")
    : null;

  if (post.instagramPermalink) {
    return (
      <a
        href={post.instagramPermalink}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-3 py-2.5 text-white transition-opacity hover:opacity-90",
          className
        )}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className={cn("font-semibold", compact ? "text-[11px]" : "text-[12px]")}>
            Posted to Instagram
          </span>
          {when && (
            <span className={cn("block opacity-90", compact ? "text-[10px]" : "text-[11px]")}>
              {when} · View post
            </span>
          )}
        </span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-2.5 text-emerald-900",
        className
      )}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      <p className={cn("font-medium", compact ? "text-[11px]" : "text-[12px]")}>
        Posted to Instagram{when ? ` · ${when}` : ""}
      </p>
    </div>
  );
}
