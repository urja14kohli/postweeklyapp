import { useMemo } from "react";
import { usePlans, type Brand } from "@/hooks/use-brand-data";
import {
  getCalendarPosts,
  getPostsForDay,
  buildSlotsForPlans,
  sortPostsBySchedule,
  getBrandPostingTimes,
  findNextScheduledPost,
} from "@/utils/schedule";

export function useSchedulePosts(brandId: string | undefined, brand: Brand | null) {
  const { data: plans, isLoading } = usePlans(brandId);
  const brandTimes = useMemo(
    () => (brand ? getBrandPostingTimes(brand) : undefined),
    [brand]
  );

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

  const calendarPosts = useMemo(() => getCalendarPosts(allPosts), [allPosts]);

  const slots = useMemo(
    () =>
      sortedPlans.length > 0 && brandTimes
        ? buildSlotsForPlans(sortedPlans, brandTimes)
        : [],
    [sortedPlans, brandTimes]
  );

  const nextScheduledPost = useMemo(
    () => findNextScheduledPost(allPosts),
    [allPosts]
  );

  function postsForDay(date: Date) {
    return getPostsForDay(calendarPosts, date);
  }

  return {
    plans: sortedPlans,
    brandId,
    isLoading,
    allPosts,
    calendarPosts,
    slots,
    nextScheduledPost,
    postsForDay,
    brandTimes,
  };
}
