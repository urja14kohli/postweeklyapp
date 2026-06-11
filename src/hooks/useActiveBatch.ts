import { useMemo } from "react";
import { usePlans, type Plan } from "@/hooks/use-brand-data";
import { getPlanProgressSummary } from "@/utils/plan-progress";

function sortPlansAsc(plans: Plan[]): Plan[] {
  return [...plans].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
}

function needsReview(plan: Plan): boolean {
  return plan.posts.some(
    (p) => (p.status === "draft" && !p.parkedAt) || p.status === "approved"
  );
}

function isIncomplete(plan: Plan): boolean {
  const { filledSlots, totalSlots } = getPlanProgressSummary(plan);
  return filledSlots < totalSlots;
}

export function selectActiveBatch(plans: Plan[]): Plan | null {
  if (plans.length === 0) return null;

  const sorted = sortPlansAsc(plans);

  const withReview = sorted.find(needsReview);
  if (withReview) return withReview;

  const incomplete = sorted.find(isIncomplete);
  if (incomplete) return incomplete;

  return sorted[sorted.length - 1];
}

export function useActiveBatch(brandId: string | undefined) {
  const { data: plans, isLoading, ...rest } = usePlans(brandId);

  const sortedPlans = useMemo(
    () => (plans ? sortPlansAsc(plans) : []),
    [plans]
  );

  const activePlan = useMemo(
    () => selectActiveBatch(sortedPlans),
    [sortedPlans]
  );

  const latestPlan = sortedPlans[sortedPlans.length - 1] ?? null;

  const nextPlan = useMemo(() => {
    if (!activePlan) return null;
    const idx = sortedPlans.findIndex((p) => p.id === activePlan.id);
    return idx >= 0 && idx < sortedPlans.length - 1 ? sortedPlans[idx + 1] : null;
  }, [activePlan, sortedPlans]);

  const activeProgress = activePlan ? getPlanProgressSummary(activePlan) : null;
  const isActiveComplete =
    activeProgress !== null &&
    activeProgress.totalSlots > 0 &&
    activeProgress.filledSlots === activeProgress.totalSlots;

  const canMakeMorePosts =
    isActiveComplete && activePlan !== null && latestPlan !== null && activePlan.id === latestPlan.id;

  const hasDraftsOnlyBatch =
    activePlan !== null &&
    !activePlan.posts.some((p) => p.status === "scheduled" || p.status === "published");

  return {
    plans: sortedPlans,
    activePlan,
    latestPlan,
    nextPlan,
    isActiveComplete,
    canMakeMorePosts,
    hasDraftsOnlyBatch,
    isLoading,
    ...rest,
  };
}
