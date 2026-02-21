import { useState } from "react";
import { FileText, RefreshCw, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Post } from "@/hooks/use-brand-data";
import { useUpdatePost, useRewritePost } from "@/hooks/use-brand-data";
import { toast } from "sonner";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const CATEGORY_LABELS: Record<string, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
};

interface PostCardProps {
  post: Post;
}

export default function PostCard({ post }: PostCardProps) {
  const [detailOpen, setDetailOpen] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const updatePost = useUpdatePost();
  const rewritePost = useRewritePost();

  const dayLabel = DAYS[post.dayOfWeek] || "Day";
  const categoryVariant = post.category as any;

  function handleApprove() {
    updatePost.mutate(
      { postId: post.id, data: { status: "approved" } },
      { onSuccess: () => toast.success("Post approved!") }
    );
  }

  function handleRewrite() {
    rewritePost.mutate(post.id);
  }

  function handleSaveCaption() {
    if (editCaption !== post.caption) {
      updatePost.mutate({ postId: post.id, data: { caption: editCaption } });
    }
    setDetailOpen(false);
  }

  return (
    <>
      <div
        className="group cursor-pointer overflow-hidden rounded-xl border border-border bg-card transition-all hover:glow-border"
        onClick={() => {
          setEditCaption(post.caption);
          setDetailOpen(true);
        }}
      >
        <div className="relative aspect-square overflow-hidden">
          {post.imageUrl ? (
            <img
              src={post.imageUrl}
              alt={dayLabel}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-secondary text-muted-foreground">
              No image
            </div>
          )}
          <div className="absolute left-2 top-2">
            <Badge variant="default" className="bg-black/70 text-white backdrop-blur-sm text-xs">
              {dayLabel}
            </Badge>
          </div>
          {post.status === "approved" && (
            <div className="absolute right-2 top-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500">
                <Check className="h-3 w-3 text-white" />
              </div>
            </div>
          )}
        </div>

        <div className="p-3 space-y-2">
          <Badge variant={categoryVariant} className="text-xs">
            {CATEGORY_LABELS[post.category] || post.category}
          </Badge>

          <div className="flex items-start gap-1.5">
            <FileText className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">CAPTION</p>
              <p className="mt-0.5 text-xs text-foreground line-clamp-3">{post.caption}</p>
            </div>
          </div>

          <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs"
              onClick={handleRewrite}
              disabled={rewritePost.isPending}
            >
              {rewritePost.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <>
                  <RefreshCw className="h-3 w-3" /> Rewrite
                </>
              )}
            </Button>
            <Button
              size="sm"
              className="flex-1 text-xs"
              onClick={handleApprove}
              disabled={post.status === "approved" || updatePost.isPending}
            >
              {post.status === "approved" ? (
                <>
                  <Check className="h-3 w-3" /> Approved
                </>
              ) : (
                "Approve"
              )}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">{dayLabel} Post</DialogTitle>
          </DialogHeader>

          {post.imageUrl && (
            <div className="overflow-hidden rounded-lg">
              <img
                src={post.imageUrl}
                alt={dayLabel}
                className="w-full aspect-square object-cover"
              />
            </div>
          )}

          <Badge variant={categoryVariant} className="w-fit text-xs">
            {CATEGORY_LABELS[post.category] || post.category}
          </Badge>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">Caption</p>
            <Textarea
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              rows={4}
              className="resize-y text-sm"
            />
          </div>

          <Button
            className="w-full"
            onClick={() => {
              handleSaveCaption();
              if (post.status !== "approved") handleApprove();
            }}
            disabled={updatePost.isPending}
          >
            <Check className="h-4 w-4" />
            {post.status === "approved" ? "Save Changes" : "Approve Post"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
