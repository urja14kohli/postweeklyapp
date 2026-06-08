import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, List, Loader2 } from "lucide-react";
import { useActiveBrand } from "@/hooks/use-brand-data";
import { useSchedulePosts } from "@/hooks/useSchedulePosts";
import ScheduleCalendar from "@/components/plan/ScheduleCalendar";
import ScheduleQueue from "@/components/plan/ScheduleQueue";
import { formatPostingFrequency } from "@/utils/plan-progress";
import { cn } from "@/lib/utils";
import type { ScheduleStatusTab } from "@/utils/schedule";

type ScheduleView = "calendar" | "queue";

const STATUS_TABS: { id: ScheduleStatusTab; label: string }[] = [
  { id: "scheduled", label: "Scheduled" },
  { id: "drafts", label: "Drafts" },
  { id: "posted", label: "Posted" },
];

export default function SchedulePage() {
  const { brand } = useActiveBrand();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<ScheduleStatusTab>("scheduled");
  const [viewMode, setViewMode] = useState<ScheduleView>("calendar");
  const { plans, isLoading, counts, filteredPosts, slots, allPosts } = useSchedulePosts(
    brand?.id,
    activeTab
  );

  useEffect(() => {
    if (searchParams.get("view") === "queue") {
      setViewMode("queue");
    }
  }, [searchParams]);

  if (!brand) return null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-[16px] font-semibold">No plan yet</p>
        <p className="mt-1.5 text-[13px] text-muted-foreground max-w-[280px]">
          Create a content plan first to see your schedule
        </p>
      </div>
    );
  }

  const brandInitial = brand.name.charAt(0).toUpperCase();
  const cadenceLabel = formatPostingFrequency(brand.postingFrequency);

  function tabCount(tab: ScheduleStatusTab): number {
    if (tab === "scheduled") return counts.scheduled;
    if (tab === "drafts") return counts.drafts;
    return counts.posted;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Schedule</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {cadenceLabel} · your rolling posting queue
          </p>
        </div>

        <div className="flex items-center rounded-xl border border-border/60 p-0.5">
          {[
            { id: "calendar" as const, icon: CalendarDays, label: "Calendar" },
            { id: "queue" as const, icon: List, label: "Queue" },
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
      </div>

      <div className="flex items-center gap-1 border-b border-border/40">
        {STATUS_TABS.map((tab) => {
          const count = tabCount(tab.id);
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative px-4 py-2.5 text-[12px] font-medium transition-colors",
                activeTab === tab.id
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              {count > 0 && (
                <span className="ml-1 text-muted-foreground">({count})</span>
              )}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-foreground" />
              )}
            </button>
          );
        })}
      </div>

      {viewMode === "calendar" ? (
        filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-[14px] font-medium text-muted-foreground">
              No {activeTab} posts
            </p>
          </div>
        ) : (
          <ScheduleCalendar
            brandId={brand.id}
            posts={filteredPosts}
            brandName={brand.name}
            brandInitial={brandInitial}
          />
        )
      ) : (
        <ScheduleQueue
          brandId={brand.id}
          tab={activeTab}
          brandName={brand.name}
          brandInitial={brandInitial}
          slots={slots}
          allPosts={allPosts}
        />
      )}
    </div>
  );
}
