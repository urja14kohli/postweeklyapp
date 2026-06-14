import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Loader2, ArrowLeft, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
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
import BatchGateModal, { NextBatchButton } from "@/components/plan/BatchGateModal";
import { useIgPreviewIdentity } from "@/hooks/useIgPreviewIdentity";
import { sortPostsBySchedule, getSavedPosts } from "@/utils/schedule";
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
    hasDraftsOnlyBatch,
    remainingDrafts,
  } = useActiveBatch(brand?.id);
  const generatePlan = useGeneratePlan(brand?.id);
  const generateNextBatch = useGenerateNextBatch(brand?.id);
  const deletePlan = useDeletePlan(brand?.id);
  const [showConfig, setShowConfig] = useState(false);
  const [configMode, setConfigMode] = useState<"remake" | "new">("new");
  const [isDeleting, setIsDeleting] = useState(false);
  const [savedOpen, setSavedOpen] = useState(true);
  const [queuePanelPostId, setQueuePanelPostId] = useState<string | null>(null);
  const [batchGateOpen, setBatchGateOpen] = useState(false);

  const brandInitial = brand?.name.charAt(0).toUpperCase() ?? "";
  const previewProps = {
    brandName: brand?.name ?? "",
    brandInitial,
    ...useIgPreviewIdentity(brand?.id, brand?.name ?? "", brandInitial),
  };

  const sortedPosts = activePlan ? sortPostsBySchedule(activePlan.posts) : [];
  const savedPosts = getSavedPosts(sortedPosts);
  const batchPosts = sortedPosts.filter((p) => !p.parkedAt);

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

  const showNextBatchButton = latestPlan !== null;

  const handleNextBatch = () => {
    if (remainingDrafts > 0) {
      setBatchGateOpen(true);
      return;
    }
    generateNextBatch.mutate();
  };

  function handleDiscarded(postId: string) {
    if (queuePanelPostId === postId) {
      const remaining = batchPosts.filter((p) => p.id !== postId);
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

  return (
    <div className="space-y-6">
      <BatchGateModal
        open={batchGateOpen}
        remainingDrafts={remainingDrafts}
        onClose={() => setBatchGateOpen(false)}
      />

      {queuePanelPost ? (
        <div className="flex h-[calc(100dvh-9.5rem)] flex-col gap-4 px-10 sm:px-16">
          <div className="flex shrink-0 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setQueuePanelPostId(null)}
              className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              ← All posts
            </button>
            {showNextBatchButton && (
              <NextBatchButton
                onClick={handleNextBatch}
                pending={generateNextBatch.isPending}
              />
            )}
          </div>
          {activePlan && batchPosts.length > 0 && (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)]">
              <div className="flex h-full min-h-0 min-w-0 flex-col">
                <PlanPostDetail
                  post={queuePanelPost}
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
      ) : (
        <div className="mx-auto w-full max-w-6xl">
          <header className="px-2 pb-6 pt-1">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-[120px]" />
              <div className="flex-1 text-center">
                <h1 className="text-[26px] font-semibold tracking-tight text-foreground sm:text-[30px]">
                  We&apos;ve got your posts ready
                </h1>
                <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-muted-foreground">
                  Curated for {brand.name}
                </p>
              </div>
              <div className="flex min-w-[120px] justify-end pt-1">
                {showNextBatchButton && (
                  <NextBatchButton
                    onClick={handleNextBatch}
                    pending={generateNextBatch.isPending}
                  />
                )}
              </div>
            </div>
            {hasDraftsOnlyBatch && (
              <div className="mt-4 flex justify-center">
                <button
                  onClick={handleRemakeWeek}
                  disabled={isDeleting}
                  className="flex items-center gap-1.5 rounded-full border border-border/80 px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground disabled:opacity-40"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3 w-3" />
                  )}
                  Regenerate batch
                </button>
              </div>
            )}
          </header>

          {activePlan && batchPosts.length > 0 && (
            <PlanPostGrid
              posts={batchPosts}
              preview={previewProps}
              onApproved={handleApproved}
              onOpenSchedule={handleOpenSchedule}
              onDiscarded={handleDiscarded}
            />
          )}
        </div>
      )}

      {activePlan && batchPosts.length === 0 && savedPosts.length === 0 && !queuePanelPost && (
        <div className="py-12 text-center">
          <p className="text-[13px] text-muted-foreground">
            {remainingDrafts === 0 && showNextBatchButton
              ? "No posts left in this batch."
              : "All posts reviewed — check Schedule for your queue"}
          </p>
          {showNextBatchButton && (
            <div className="mt-4">
              <NextBatchButton
                onClick={handleNextBatch}
                pending={generateNextBatch.isPending}
                className="mx-auto"
              />
            </div>
          )}
        </div>
      )}

      {savedPosts.length > 0 && (
        <div className={cn("rounded-2xl border border-border/60 bg-card", !queuePanelPost && "mx-auto max-w-6xl")}>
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
                    onClick={() => setQueuePanelPostId(post.id)}
                    className={cn(
                      "h-14 w-14 overflow-hidden rounded-xl border transition-all",
                      queuePanelPostId === post.id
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
