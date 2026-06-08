import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Loader2, ArrowLeft, RotateCcw, CalendarPlus } from "lucide-react";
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
import { sortPostsBySchedule } from "@/utils/schedule";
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
  const sortedPostsLength = activePlan?.posts.length ?? 0;

  useEffect(() => {
    if (activeIndex >= sortedPostsLength && sortedPostsLength > 0) {
      setActiveIndex(sortedPostsLength - 1);
    }
  }, [sortedPostsLength, activeIndex]);

  useEffect(() => {
    setActiveIndex(0);
  }, [activePlan?.id]);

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
  const sortedPosts = activePlan ? sortPostsBySchedule(activePlan.posts) : [];
  const brandInitial = brand.name.charAt(0).toUpperCase();
  const progressSubtitle = progress ? formatPlanProgressSubtitle(progress) : "";
  const batchTitle = activePlan ? getBatchLabel(activePlan.startDate) : "This week";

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

      {activePlan && sortedPosts.length > 0 && (
        <div className="flex min-h-[560px] items-center gap-8">
          <PostStoryRail
            posts={sortedPosts}
            activeIndex={Math.min(activeIndex, sortedPosts.length - 1)}
            onSelect={setActiveIndex}
          />
          <PostStack
            posts={sortedPosts}
            activeIndex={Math.min(activeIndex, sortedPosts.length - 1)}
            onIndexChange={setActiveIndex}
            brandName={brand.name}
            brandInitial={brandInitial}
            brandId={brand.id}
          />
        </div>
      )}
    </div>
  );
}
