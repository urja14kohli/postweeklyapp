import { Heart, MessageCircle, Send, Bookmark, Check, ExternalLink } from "lucide-react";
import type { Post } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
  offer: "Offer",
};

interface PostPreviewProps {
  post: Post;
  brandName: string;
  brandInitial: string;
  profilePictureUrl?: string | null;
  igUsername?: string | null;
  headerName?: string;
  captionHandle?: string;
  className?: string;
}

function PostedPill({ permalink }: { permalink?: string | null }) {
  const pill = (
    <span className="flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-2 py-0.5 text-[9px] font-medium text-white">
      <Check className="h-2.5 w-2.5" /> Posted
      {permalink && <ExternalLink className="h-2 w-2 opacity-80" />}
    </span>
  );

  if (permalink) {
    return (
      <a href={permalink} target="_blank" rel="noopener noreferrer" className="hover:opacity-90 transition-opacity">
        {pill}
      </a>
    );
  }

  return pill;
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
        published ? "border-pink-200/60" : scheduled ? "border-blue-200/60" : approved ? "border-green-200" : "border-border/60",
        className
      )}
    >
      <div className="flex items-center justify-between px-3.5 py-2.5">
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
            <p className="truncate text-[12px] font-semibold leading-tight">
              {displayHeader}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[9px] font-medium text-muted-foreground uppercase tracking-wider">
            {CATEGORY_LABELS[post.category] || post.category}
          </span>
          {scheduled && (
            <span className="flex items-center gap-0.5 rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-medium text-blue-700">
              <Check className="h-2.5 w-2.5" /> In queue
            </span>
          )}
          {published && <PostedPill permalink={post.instagramPermalink} />}
          {approved && !published && (
            <span className="flex items-center gap-0.5 rounded-full bg-green-50 px-2 py-0.5 text-[9px] font-medium text-green-700">
              <Check className="h-2.5 w-2.5" /> Approved
            </span>
          )}
        </div>
      </div>

      <div className="relative aspect-square overflow-hidden bg-secondary">
        {post.imageUrl ? (
          <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
            No image
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-3.5 py-2.5">
        <div className="flex items-center gap-4">
          <Heart className="h-5 w-5 text-foreground/70" />
          <MessageCircle className="h-5 w-5 text-foreground/70" />
          <Send className="h-5 w-5 text-foreground/70" />
        </div>
        <Bookmark className="h-5 w-5 text-foreground/70" />
      </div>

      <div className="px-3.5 pb-3">
        <p className="text-[12px] leading-relaxed">
          <span className="font-semibold">{displayHandle} </span>
          {post.caption}
        </p>
      </div>
    </div>
  );
}
