import type { Post } from "@/hooks/use-brand-data";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import PostPreview from "./PostPreview";
import PostActionDock from "./PostActionDock";

interface IGPostCardProps {
  post: Post;
  brandName: string;
  brandInitial: string;
  brandId: string;
}

export default function IGPostCard({ post, brandName, brandInitial, brandId }: IGPostCardProps) {
  const previewProps = {
    brandName,
    brandInitial,
    ...useIgPreviewIdentity(brandId, brandName, brandInitial),
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
      <PostPreview post={post} {...previewProps} />
      {post.status !== "published" && (
        <div className="border-t border-border/40 px-3.5 py-2.5">
          <PostActionDock post={post} brandId={brandId} />
        </div>
      )}
    </div>
  );
}
