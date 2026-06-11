import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Loader2, ArrowLeft, RotateCcw, CalendarPlus, ChevronDown, ChevronUp } from "lucide-react";
import {
  useActiveBrand,
  useProducts,
  useGeneratePlan,
  useGenerateNextBatch,
  useDeletePlan,
  type GeneratePlanInput,
} from "@/hooks/use-brand-data";
import { useActiveBatch } from "@/hooks/useActiveBatch";
import PlanConfig from "@/components/plan/PlanConfig";
import GenerateProgress from "@/components/plan/GenerateProgress";
import PostStoryRail from "@/components/plan/PostStoryRail";
import PostStack from "@/components/plan/PostStack";
import PostPreview from "@/components/plan/PostPreview";
import PostActionDock from "@/components/plan/PostActionDock";
import PlanQueueSidePanel from "@/components/plan/PlanQueueSidePanel";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import { sortPostsBySchedule, getReviewPosts, getSavedPosts } from "@/utils/schedule";
import {
  getPlanProgressSummary,
  formatPlanProgressSubtitle,
  getBatchLabel,
} from "@/utils/plan-progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function PlanPage() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const {
    activePlan,
    latestPlan,
    plans,
    isLoading: planLoading,
    canMakeMorePosts,
    isActiveComplete,
    hasDraftsOnlyBatch,
  } = useActiveBatch(brand?.id);
  const generatePlan = useGeneratePlan(brand?.id);
  const generateNextBatch = useGenerateNextBatch(brand?.id);
  const deletePlan = useDeletePlan(brand?.id);
  const [showConfig, setShowConfig] = useState(false);
  const [configMode, setConfigMode] = useState<"remake" | "new">("new");
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [savedOpen, setSavedOpen] = useState(true);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);
  const [queuePanelPostId, setQueuePanelPostId] = useState<string | null>(null);
  const postColumnRef = useRef<HTMLDivElement>(null);
  const [splitHeight, setSplitHeight] = useState(0);

  const brandInitial = brand?.name.charAt(0).toUpperCase() ?? "";
  const previewProps = {
    brandName: brand?.name ?? "",
    brandInitial,
    ...useIgPreviewIdentity(brand?.id, brand?.name ?? "", brandInitial),
  };

  const sortedPosts = activePlan ? sortPostsBySchedule(activePlan.posts) : [];
  const reviewPosts = getReviewPosts(sortedPosts);
  const savedPosts = getSavedPosts(sortedPosts);
  const sortedPostsLength = reviewPosts.length;

  useEffect(() => {
    if (activeIndex >= sortedPostsLength && sortedPostsLength > 0) {
      setActiveIndex(sortedPostsLength - 1);
    }
  }, [sortedPostsLength, activeIndex]);

  useEffect(() => {
    setActiveIndex(0);
  }, [activePlan?.id]);

  useEffect(() => {
    const el = postColumnRef.current;
    if (!el || !queuePanelPostId) return;

    function updateHeight() {
      if (postColumnRef.current) {
        setSplitHeight(postColumnRef.current.offsetHeight);
      }
    }

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [queuePanelPostId, activeIndex, reviewPosts.length]);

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

  const progress = activePlan ? getPlanProgressSummary(activePlan) : null;

  const showMakeMoreButton =
    activePlan !== null && latestPlan !== null && activePlan.id === latestPlan.id;

  const handleMakeMorePosts = () => {
    if (!progress || !isActiveComplete) {
      if (progress) {
        toast.message(
          `Queue all ${progress.filledSlots}/${progress.totalSlots} posts of your week first`
        );
      }
      return;
    }
    generateNextBatch.mutate();
  };

  const isGenerating = generatePlan.isPending || generateNextBatch.isPending;

  if (!brand) return null;

  const hasProducts = (products?.length || 0) > 0;
  const hasPlan = !!activePlan;
  const progressSubtitle = progress ? formatPlanProgressSubtitle(progress) : "";
  const batchTitle = activePlan ? getBatchLabel(activePlan.startDate) : "This week";
  const selectedSaved = savedPosts.find((p) => p.id === selectedSavedId) ?? null;
  const queuePanelPost =
    plans.flatMap((p) => p.posts).find((p) => p.id === queuePanelPostId) ?? null;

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
      configMode === "remake" ? "Remake this week" : showConfig && hasPlan ? "New plan" : "Create your plan";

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

  return (
    <div className="space-y-5">
        <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{batchTitle}</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">{progressSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {hasDraftsOnlyBatch && (
            <button
              onClick={handleRemakeWeek}
              disabled={isDeleting}
              className="flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
            >
              {isDeleting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RotateCcw className="h-3 w-3" />
              )}
              Remake week
            </button>
          )}
          {showMakeMoreButton && (
            <button
              onClick={handleMakeMorePosts}
              disabled={generateNextBatch.isPending && canMakeMorePosts}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-medium transition-all",
                canMakeMorePosts
                  ? "bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40"
                  : "border border-border/60 text-muted-foreground opacity-40 hover:opacity-55"
              )}
            >
              {generateNextBatch.isPending && canMakeMorePosts ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <CalendarPlus className="h-3 w-3" />
              )}
              Make more posts
            </button>
          )}
        </div>
      </div>

      {activePlan && reviewPosts.length > 0 && (
        queuePanelPost ? (
          <div className="flex w-full items-start gap-3">
            <div className="flex w-14 shrink-0 items-center justify-center self-stretch">
              <PostStoryRail
                posts={reviewPosts}
                activeIndex={Math.min(activeIndex, reviewPosts.length - 1)}
                onSelect={setActiveIndex}
              />
            </div>
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <div
                ref={postColumnRef}
                className="flex w-full max-w-[420px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-background p-4"
              >
                <PostStack
                  posts={reviewPosts}
                  activeIndex={Math.min(activeIndex, reviewPosts.length - 1)}
                  onIndexChange={setActiveIndex}
                  brandName={brand.name}
                  brandInitial={brandInitial}
                  brandId={brand.id}
                  onApproved={(post) => setQueuePanelPostId(post.id)}
                  queuePanelOpen
                />
              </div>
              <PlanQueueSidePanel
                plans={plans}
                brand={brand}
                focusPost={queuePanelPost}
                onClose={() => setQueuePanelPostId(null)}
                style={splitHeight > 0 ? { height: splitHeight } : undefined}
                className="min-w-0 flex-1"
              />
            </div>
          </div>
        ) : (
          <div className="flex w-full justify-center">
            <div className="flex items-start gap-3">
              <div className="flex w-14 shrink-0 items-center justify-center self-stretch">
                <PostStoryRail
                  posts={reviewPosts}
                  activeIndex={Math.min(activeIndex, reviewPosts.length - 1)}
                  onSelect={setActiveIndex}
                />
              </div>
              <PostStack
                posts={reviewPosts}
                activeIndex={Math.min(activeIndex, reviewPosts.length - 1)}
                onIndexChange={setActiveIndex}
                brandName={brand.name}
                brandInitial={brandInitial}
                brandId={brand.id}
                onApproved={(post) => setQueuePanelPostId(post.id)}
              />
            </div>
          </div>
        )
      )}

      {activePlan && reviewPosts.length === 0 && savedPosts.length === 0 && (
        <p className="py-12 text-center text-[13px] text-muted-foreground">
          All posts reviewed — check Schedule for your queue
        </p>
      )}

      {savedPosts.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-card">
          <button
            onClick={() => setSavedOpen(!savedOpen)}
            className="flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <div>
              <p className="text-[13px] font-semibold">Saved for later</p>
              <p className="text-[11px] text-muted-foreground">
                {savedPosts.length} post{savedPosts.length !== 1 ? "s" : ""} parked from schedule
              </p>
            </div>
            {savedOpen ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {savedOpen && (
            <div className="border-t border-border/40 p-4">
              <div className="flex flex-wrap gap-2">
                {savedPosts.map((post) => (
                  <button
                    key={post.id}
                    onClick={() => setSelectedSavedId(post.id === selectedSavedId ? null : post.id)}
                    className={cn(
                      "h-14 w-14 overflow-hidden rounded-xl border transition-all",
                      selectedSavedId === post.id
                        ? "border-foreground ring-2 ring-foreground/20"
                        : "border-border/60 hover:border-border"
                    )}
                  >
                    {post.imageUrl ? (
                      <img
                        src={`${post.imageUrl}?v=${post.updatedAt}`}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-secondary text-[9px] text-muted-foreground">
                        —
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {selectedSaved && (
                <div className="mt-4 flex items-start gap-5">
                  <div className="max-w-sm space-y-3">
                    <PostPreview post={selectedSaved} {...previewProps} />
                    <PostActionDock
                      post={selectedSaved}
                      brandId={brand.id}
                      onSuccess={() => setSelectedSavedId(null)}
                      onApproved={() => setQueuePanelPostId(selectedSaved.id)}
                    />
                  </div>
                  {queuePanelPost && queuePanelPost.id === selectedSaved.id && (
                    <PlanQueueSidePanel
                      plans={plans}
                      brand={brand}
                      focusPost={queuePanelPost}
                      onClose={() => setQueuePanelPostId(null)}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
