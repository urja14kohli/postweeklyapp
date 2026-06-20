import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Loader2, ArrowLeft, RotateCcw, ChevronDown, Sparkles } from "lucide-react";
import {
  useActiveBrand,
  useProducts,
  useGeneratePlan,
  useGenerateNextBatch,
  useDeletePlan,
  type GeneratePlanInput,
  type Post,
} from "@/hooks/use-brand-data";
import { useActiveBatch } from "@/hooks/useActiveBatch";
import PlanConfig from "@/components/plan/PlanConfig";
import GenerateProgress from "@/components/plan/GenerateProgress";
import PlanPostGrid from "@/components/plan/PlanPostGrid";
import PlanPostDetail from "@/components/plan/PlanPostDetail";
import PlanQueueSidePanel from "@/components/plan/PlanQueueSidePanel";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import { sortPostsBySchedule } from "@/utils/schedule";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─── Filter types ──────────────────────────────────────────────────────────

type PostFilter = "all" | "to_review" | "approved" | "queued" | "posted";
type SortOrder = "newest" | "oldest";

interface FilterDef {
  id: PostFilter;
  label: string;
}

const FILTERS: FilterDef[] = [
  { id: "all", label: "All" },
  { id: "to_review", label: "Review" },
  { id: "approved", label: "Approved" },
  { id: "queued", label: "Scheduled" },
  { id: "posted", label: "Published" },
];

function matchesFilter(post: Post, filter: PostFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "to_review":
      return post.status === "draft";
    case "approved":
      return post.status === "approved";
    case "queued":
      return post.status === "scheduled";
    case "posted":
      return post.status === "published";
    default:
      return true;
  }
}

function countForFilter(posts: Post[], filter: PostFilter): number {
  return posts.filter((p) => matchesFilter(p, filter)).length;
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function PlanPage() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const {
    activePlan,
    latestPlan,
    plans,
    isLoading: planLoading,
    hasDraftsOnlyBatch,
  } = useActiveBatch(brand?.id);
  const generatePlan = useGeneratePlan(brand?.id);
  const generateNextBatch = useGenerateNextBatch(brand?.id);
  const deletePlan = useDeletePlan(brand?.id);
  const [showConfig, setShowConfig] = useState(false);
  const [configMode, setConfigMode] = useState<"remake" | "new">("new");
  const [isDeleting, setIsDeleting] = useState(false);
  const [queuePanelPostId, setQueuePanelPostId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<PostFilter | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const brandInitial = brand?.name.charAt(0).toUpperCase() ?? "";
  const previewProps = {
    brandName: brand?.name ?? "",
    brandInitial,
    ...useIgPreviewIdentity(brand?.id, brand?.name ?? "", brandInitial),
  };

  // Collect ALL posts from ALL plans
  const allPosts = useMemo(() => {
    const posts = plans.flatMap((p) => p.posts);
    return sortPostsBySchedule(posts);
  }, [plans]);

  // Counts
  const counts = useMemo(() => {
    const result: Record<PostFilter, number> = {
      all: 0, to_review: 0, approved: 0, queued: 0, posted: 0,
    };
    for (const f of FILTERS) {
      result[f.id] = countForFilter(allPosts, f.id);
    }
    return result;
  }, [allPosts]);

  // Default: "to_review" if drafts exist, else "all"
  const resolvedFilter = activeFilter ?? (counts.to_review > 0 ? "to_review" : "all");

  // Filtered + sorted
  const filteredPosts = useMemo(() => {
    const filtered = allPosts.filter((p) => matchesFilter(p, resolvedFilter));
    if (sortOrder === "newest") return [...filtered].reverse();
    return filtered;
  }, [allPosts, resolvedFilter, sortOrder]);

  const handleGenerate = (input: GeneratePlanInput) => {
    generatePlan.mutate(input, { onSuccess: () => setShowConfig(false) });
  };

  const handleRemakeWeek = async () => {
    if (!activePlan) return;
    setIsDeleting(true);
    try {
      await deletePlan.mutateAsync(activePlan.id);
    } finally {
      setIsDeleting(false);
    }
    setConfigMode("remake");
    setShowConfig(true);
  };

  const showGenerateMore = latestPlan !== null;

  const handleGenerateMore = () => {
    if (counts.to_review > 0) {
      toast.error(`Clear the review first. There are ${counts.to_review} posts to be reviewed.`);
      return;
    }
    generateNextBatch.mutate();
  };

  function handleDiscarded(postId: string) {
    if (queuePanelPostId === postId) {
      const remaining = filteredPosts.filter((p) => p.id !== postId);
      setQueuePanelPostId(remaining[0]?.id ?? null);
    }
  }

  function handleApproved(post: Post) {
    setQueuePanelPostId(post.id);
  }

  function handleOpenSchedule(post: Post) {
    setQueuePanelPostId(post.id);
  }

  const isGenerating = generatePlan.isPending || generateNextBatch.isPending;

  if (!brand) return null;

  const hasProducts = (products?.length || 0) > 0;
  const hasPlan = !!activePlan;
  const queuePanelPost =
    plans.flatMap((p) => p.posts).find((p) => p.id === queuePanelPostId) ?? null;

  // ─── Empty states ─────────────────────────────────────────────────────

  if (!hasProducts) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
          <Package className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-[16px] font-semibold">Add a product to get started</p>
        <p className="mt-1.5 text-[13px] text-muted-foreground max-w-[280px] text-center">
          We need at least one product to create your content plan
        </p>
        <button
          onClick={() => navigate("/products")}
          className="mt-5 flex items-center gap-1.5 rounded-xl bg-foreground px-5 py-2.5 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90"
        >
          <Plus className="h-3.5 w-3.5" /> Add product
        </button>
      </div>
    );
  }

  if (isGenerating) {
    return <GenerateProgress />;
  }

  if ((!hasPlan && !planLoading) || showConfig) {
    const configTitle =
      configMode === "remake" ? "Regenerate batch" : showConfig && hasPlan ? "New plan" : "Create your plan";

    return (
      <div className="space-y-6">
        {showConfig && hasPlan && (
          <button
            onClick={() => setShowConfig(false)}
            className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to plan
          </button>
        )}
        <div>
          <h1 className="text-xl font-semibold">{configTitle}</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            Choose your products, frequency, and content goal
          </p>
        </div>
        <PlanConfig
          products={products || []}
          onGenerate={handleGenerate}
          isLoading={isGenerating}
          existingPlan={configMode === "remake" || showConfig ? activePlan : null}
        />
      </div>
    );
  }

  // ─── Detail / side panel view ─────────────────────────────────────────

  if (queuePanelPost) {
    return (
      <div className="space-y-6">
        <div className="flex h-[calc(100dvh-9.5rem)] flex-col gap-4 px-10 sm:px-16">
          <div className="flex shrink-0 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setQueuePanelPostId(null)}
              className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              ← All posts
            </button>
          </div>
          {activePlan && (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)]">
              <div className="flex h-full min-h-0 min-w-0 flex-col">
                <PlanPostDetail
                  post={queuePanelPost}
                  brand={brand}
                  plans={plans}
                  brandName={previewProps.brandName}
                  brandInitial={previewProps.brandInitial}
                  profilePictureUrl={previewProps.profilePictureUrl}
                  igUsername={previewProps.igUsername}
                  className="h-full min-h-0"
                  onDiscarded={() => handleDiscarded(queuePanelPost.id)}
                />
              </div>
              <PlanQueueSidePanel
                plans={plans}
                brand={brand}
                focusPost={queuePanelPost}
                onClose={() => setQueuePanelPostId(null)}
                className="min-h-0 min-w-0"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Main grid view ───────────────────────────────────────────────────

  return (
    <div className="mx-auto w-full max-w-6xl space-y-0 px-2">
      {/* ── Header: compact, workspace feel ─────────────────────────── */}
      <header className="pb-6 pt-1">
        <div className="flex items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
              Your content
            </h1>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Review, edit, and schedule your next posts.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {hasDraftsOnlyBatch && (
              <button
                onClick={handleRemakeWeek}
                disabled={isDeleting}
                className="flex items-center gap-1.5 rounded-full border border-border/60 px-3.5 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground disabled:opacity-40"
              >
                {isDeleting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )}
                Regenerate
              </button>
            )}
            {showGenerateMore && (
              <button
                type="button"
                onClick={handleGenerateMore}
                disabled={generateNextBatch.isPending}
                className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[12px] font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 disabled:opacity-40"
              >
                {generateNextBatch.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Create more posts
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Controls row: filters left, sort right ──────────────────── */}
      {allPosts.length > 0 && (
        <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-4">
          {/* Filters */}
          <nav className="flex items-center gap-0.5">
            {FILTERS.map((f) => {
              const count = counts[f.id];
              const isActive = resolvedFilter === f.id;
              if (count === 0 && f.id !== "all") return null;
              return (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={cn(
                    "relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground/70 hover:text-foreground"
                  )}
                >
                  {f.label} {isActive && count > 0 && <span className="ml-1 opacity-70">({count})</span>}
                  {isActive && (
                    <span className="absolute inset-x-1 -bottom-[17px] h-[2px] rounded-full bg-foreground" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sort */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {sortOrder === "newest" ? "Latest first" : "Oldest first"}
              <ChevronDown className={cn("h-3 w-3 transition-transform", sortOrder === "oldest" && "rotate-180")} />
            </button>
          </div>
        </div>
      )}

      {/* ── Grid ────────────────────────────────────────────────────── */}
      <div className="pt-6">
        {filteredPosts.length > 0 ? (
          <PlanPostGrid
            posts={filteredPosts}
            preview={previewProps}
            onApproved={handleApproved}
            onOpenSchedule={handleOpenSchedule}
            onDiscarded={handleDiscarded}
            hideStatusPills={resolvedFilter !== "all"}
          />
        ) : allPosts.length > 0 ? (
          <div className="py-20 text-center">
            <p className="text-[14px] text-muted-foreground">
              Nothing here yet
            </p>
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="text-[13px] text-muted-foreground">
              No posts yet — create your first batch above
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
