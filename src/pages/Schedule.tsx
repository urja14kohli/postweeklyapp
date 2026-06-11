import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, List, Loader2 } from "lucide-react";
import { useActiveBrand } from "@/hooks/use-brand-data";
import { useSchedulePosts } from "@/hooks/useSchedulePosts";
import ScheduleCalendar from "@/components/plan/ScheduleCalendar";
import PostingRhythmPanel from "@/components/plan/PostingRhythmPanel";
import { formatRhythmSummary } from "@/utils/schedule";
import { cn } from "@/lib/utils";

type ScheduleView = "calendar" | "queue";

export default function SchedulePage() {
  const { brand } = useActiveBrand();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<ScheduleView>(() =>
    searchParams.get("view") === "queue" ? "queue" : "calendar"
  );
  const { plans, isLoading, calendarPosts, nextScheduledPost, brandTimes, slots } =
    useSchedulePosts(brand?.id, brand);

  useEffect(() => {
    setViewMode(searchParams.get("view") === "queue" ? "queue" : "calendar");
  }, [searchParams]);

  function switchView(mode: ScheduleView) {
    setViewMode(mode);
    if (mode === "queue") {
      setSearchParams({ view: "queue" }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  if (!brand) return null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center px-10 py-24 sm:px-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-10 py-24 text-center sm:px-16">
        <p className="text-[16px] font-semibold">No plan yet</p>
        <p className="mt-1.5 text-[13px] text-muted-foreground max-w-[280px]">
          Create a content plan first to see your schedule
        </p>
      </div>
    );
  }

  const brandInitial = brand.name.charAt(0).toUpperCase();
  const cadenceLabel = brandTimes
    ? formatRhythmSummary(brand.postingFrequency, brandTimes)
    : "";

  return (
    <div className="flex flex-col gap-4 px-10 sm:px-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Schedule</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {viewMode === "calendar"
              ? `${cadenceLabel} · scheduled & posted`
              : `${cadenceLabel} · posting rhythm`}
          </p>
        </div>

        <div className="flex items-center rounded-xl border border-border/60 p-0.5">
          {[
            { id: "calendar" as const, icon: CalendarDays, label: "Calendar" },
            { id: "queue" as const, icon: List, label: "Queue" },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => switchView(v.id)}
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
      </div>

      {viewMode === "calendar" ? (
        calendarPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-[14px] font-medium text-muted-foreground">
              No scheduled or posted content yet
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Approve posts on Plan and add them to your queue
            </p>
          </div>
        ) : (
          <ScheduleCalendar
            brandId={brand.id}
            posts={calendarPosts}
            brandName={brand.name}
            brandInitial={brandInitial}
          />
        )
      ) : (
        <PostingRhythmPanel
          brand={brand}
          nextScheduled={nextScheduledPost ?? null}
          slots={slots}
        />
      )}
    </div>
  );
}
