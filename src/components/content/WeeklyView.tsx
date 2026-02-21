import type { Batch } from "@/hooks/use-brand-data";
import PostCard from "./PostCard";

interface WeeklyViewProps {
  batch: Batch;
}

export default function WeeklyView({ batch }: WeeklyViewProps) {
  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
      {batch.posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
