import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Settings2, Loader2, LayoutGrid, List, CalendarDays, ArrowLeft, Sparkles } from "lucide-react";
import {
  useActiveBrand,
  useProducts,
  useCurrentPlan,
  useGeneratePlan,
  useDeletePlan,
  type GeneratePlanInput,
} from "@/hooks/use-brand-data";
import PlanCalendar from "@/components/plan/PlanCalendar";
import PlanConfig from "@/components/plan/PlanConfig";
import GenerateProgress from "@/components/plan/GenerateProgress";
import PostQueue from "@/components/plan/PostQueue";
import IGPostCard from "@/components/plan/IGPostCard";
import { cn } from "@/lib/utils";

const FREQUENCY_LABELS: Record<string, string> = {
  "3_per_week": "3/week",
  "5_per_week": "5/week",
  daily: "Daily",
  twice_daily: "2x daily",
};

const GOAL_LABELS: Record<string, string> = {
  stay_consistent: "Consistent",
  launch_product: "Launch",
  increase_sales: "Sales",
  build_brand: "Brand",
};

type ViewMode = "feed" | "calendar" | "queue";

export default function PlanPage() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const { data: currentPlan, isLoading: planLoading } = useCurrentPlan(brand?.id);
  const generatePlan = useGeneratePlan(brand?.id);
  const deletePlan = useDeletePlan(brand?.id);
  const [showConfig, setShowConfig] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("feed");

  const handleGenerate = (input: GeneratePlanInput) => {
    generatePlan.mutate(input, {
      onSuccess: () => setShowConfig(false),
    });
  };

  const handleNewPlan = async () => {
    if (currentPlan) {
      setIsDeleting(true);
      try {
        await deletePlan.mutateAsync(currentPlan.id);
      } finally {
        setIsDeleting(false);
      }
    }
    setShowConfig(true);
  };

  const isGenerating = generatePlan.isPending;

  if (!brand) return null;

  const hasProducts = (products?.length || 0) > 0;
  const hasPlan = !!currentPlan;
  const approvedCount = currentPlan?.posts.filter((p) => p.status === "approved").length || 0;
  const totalPosts = currentPlan?.posts.length || 0;

  // No products yet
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

  // Currently generating
  if (isGenerating) {
    return <GenerateProgress />;
  }

  // Show config
  if ((!hasPlan && !planLoading) || showConfig) {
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
          <h1 className="text-xl font-semibold">
            {showConfig && hasPlan ? "New plan" : "Create your plan"}
          </h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            Choose your products, frequency, and content goal
          </p>
        </div>
        <PlanConfig
          products={products || []}
          onGenerate={handleGenerate}
          isLoading={isGenerating}
          existingPlan={showConfig ? currentPlan : null}
        />
      </div>
    );
  }

  // Plan ready
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">This week</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {approvedCount} of {totalPosts} approved
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-xl border border-border/60 p-0.5">
            {[
              { id: "feed" as const, icon: List, label: "Feed" },
              { id: "calendar" as const, icon: CalendarDays, label: "Calendar" },
              { id: "queue" as const, icon: LayoutGrid, label: "Queue" },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-all",
                  viewMode === v.id
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <v.icon className="h-3 w-3" />
                {v.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleNewPlan}
            disabled={isDeleting}
            className="flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary/50 disabled:opacity-40"
          >
            {isDeleting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            New plan
          </button>
        </div>
      </div>

      {/* Plan info bar */}
      {currentPlan && (
        <div className="flex items-center gap-4 text-[12px]">
          <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">
            {FREQUENCY_LABELS[currentPlan.frequency] || currentPlan.frequency}
          </span>
          {currentPlan.goal && (
            <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">
              {GOAL_LABELS[currentPlan.goal] || currentPlan.goal}
            </span>
          )}
          <span className="text-muted-foreground">
            {totalPosts} posts
            {currentPlan.weeks > 1 ? ` · ${currentPlan.weeks} weeks` : ""}
          </span>
        </div>
      )}

      {/* Views */}
      {currentPlan && viewMode === "feed" && (
        <div className="grid grid-cols-1 gap-5 max-w-md mx-auto">
          {[...currentPlan.posts]
            .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
            .map((post) => (
              <IGPostCard
                key={post.id}
                post={post}
                brandName={brand.name}
                brandInitial={brand.name.charAt(0).toUpperCase()}
              />
            ))}
        </div>
      )}

      {currentPlan && viewMode === "calendar" && (
        <PlanCalendar plan={currentPlan} />
      )}

      {currentPlan && viewMode === "queue" && (
        <div className="max-w-xl">
          <PostQueue plan={currentPlan} />
        </div>
      )}
    </div>
  );
}
