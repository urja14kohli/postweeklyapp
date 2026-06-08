import { useMemo } from "react";
import { usePlans } from "@/hooks/use-brand-data";
import {
  filterPostsByTab,
  getPostsForDay,
  buildSlotsForPlans,
  sortPostsBySchedule,
  type ScheduleStatusTab,
  type SlotEntry,
} from "@/utils/schedule";

export function useSchedulePosts(brandId: string | undefined, tab: ScheduleStatusTab) {
  const { data: plans, isLoading } = usePlans(brandId);

  const sortedPlans = useMemo(
    () =>
      plans
        ? [...plans].sort(
            (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
          )
        : [],
    [plans]
  );

  const allPosts = useMemo(() => {
    const merged = sortedPlans.flatMap((p) => p.posts);
    return sortPostsBySchedule(merged);
  }, [sortedPlans]);

  const filteredPosts = useMemo(
    () => filterPostsByTab(allPosts, tab),
    [allPosts, tab]
  );

  const counts = useMemo(
    () => ({
      scheduled: filterPostsByTab(allPosts, "scheduled").length,
      drafts: filterPostsByTab(allPosts, "drafts").length,
      posted: filterPostsByTab(allPosts, "posted").length,
    }),
    [allPosts]
  );

  const slots = useMemo(
    () => (sortedPlans.length > 0 ? buildSlotsForPlans(sortedPlans) : []),
    [sortedPlans]
  );

  function postsForDay(date: Date) {
    return getPostsForDay(filteredPosts, date);
  }

  function slotsForTab(): SlotEntry[] {
    if (sortedPlans.length === 0) return [];
    return slots
      .map((slot) => ({
        ...slot,
        post: slot.post && filterPostsByTab([slot.post], tab).length > 0 ? slot.post : null,
      }))
      .filter((slot) => {
        if (tab === "drafts") return !slot.post;
        return slot.post !== null;
      });
  }

  return {
    plans: sortedPlans,
    brandId,
    isLoading,
    allPosts,
    filteredPosts,
    counts,
    slots,
    postsForDay,
    slotsForTab,
  };
}
