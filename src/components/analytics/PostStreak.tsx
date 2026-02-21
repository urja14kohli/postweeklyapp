import { useMemo, useState } from "react";
import {
  Flame,
  TrendingUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { Batch } from "@/hooks/use-brand-data";
import {
  startOfWeek,
  endOfWeek,
  eachWeekOfInterval,
  eachDayOfInterval,
  format,
  subWeeks,
  addWeeks,
  isToday,
  isSameDay,
  startOfDay,
} from "date-fns";

interface PostStreakProps {
  batches: Batch[];
  weekStreak: number;
  totalPosts: number;
}

const WEEKS_TO_SHOW = 16;
const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PostStreak({
  batches,
  weekStreak,
  totalPosts,
}: PostStreakProps) {
  const [hoveredDay, setHoveredDay] = useState<{
    date: Date;
    count: number;
    x: number;
    y: number;
  } | null>(null);

  const { weeks, monthLabels, postMap, rangeStart, rangeEnd } = useMemo(() => {
    const now = new Date();
    const end = endOfWeek(now, { weekStartsOn: 1 });
    const start = startOfWeek(subWeeks(now, WEEKS_TO_SHOW - 1), {
      weekStartsOn: 1,
    });

    const weekStarts = eachWeekOfInterval(
      { start, end },
      { weekStartsOn: 1 }
    );

    const postsByDate = new Map<string, number>();
    batches.forEach((batch) => {
      const batchWeekStart = startOfDay(new Date(batch.weekStart));
      batch.posts.forEach((post) => {
        const postDate = new Date(batchWeekStart);
        postDate.setDate(postDate.getDate() + post.dayOfWeek);
        const key = format(postDate, "yyyy-MM-dd");
        postsByDate.set(key, (postsByDate.get(key) || 0) + 1);
      });
    });

    const allWeeks = weekStarts.map((weekStart) => {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: weekStart, end: weekEnd });
    });

    const labels: { label: string; colIndex: number }[] = [];
    let prevMonth = -1;
    allWeeks.forEach((week, wIdx) => {
      const month = week[0].getMonth();
      if (month !== prevMonth) {
        labels.push({ label: format(week[0], "MMM"), colIndex: wIdx });
        prevMonth = month;
      }
    });

    return {
      weeks: allWeeks,
      monthLabels: labels,
      postMap: postsByDate,
      rangeStart: start,
      rangeEnd: end,
    };
  }, [batches]);

  function getCellIntensity(date: Date): number {
    const key = format(date, "yyyy-MM-dd");
    return postMap.get(key) || 0;
  }

  function getCellColor(count: number, today: boolean): string {
    if (today && count === 0) return "bg-primary/10 ring-1 ring-primary/40";
    if (count === 0) return "bg-secondary";
    if (count === 1) return "bg-primary/40";
    if (count === 2) return "bg-primary/70";
    return "bg-primary";
  }

  const activeDays = Array.from(postMap.values()).filter((v) => v > 0).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <Flame className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold">Posting Activity</p>
            <p className="text-xs text-muted-foreground">
              {format(rangeStart, "MMM d, yyyy")} –{" "}
              {format(rangeEnd, "MMM d, yyyy")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-2xl font-bold text-primary">{weekStreak}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Week streak
            </p>
          </div>
          <Separator orientation="vertical" className="h-10" />
          <div className="text-right">
            <p className="text-2xl font-bold">{totalPosts}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Total posts
            </p>
          </div>
          <Separator orientation="vertical" className="h-10" />
          <div className="text-right">
            <p className="text-2xl font-bold">{activeDays}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Active days
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        {/* Month labels */}
        <div className="ml-8 flex">
          {monthLabels.map((m, i) => (
            <div
              key={i}
              className="text-[10px] text-muted-foreground"
              style={{
                position: "absolute",
                left: `${m.colIndex * 18 + 32}px`,
              }}
            >
              {m.label}
            </div>
          ))}
        </div>

        <div className="mt-5 flex gap-0">
          {/* Day labels */}
          <div className="flex w-8 shrink-0 flex-col gap-[3px] pr-1 pt-0">
            {DAYS_OF_WEEK.map((day, i) => (
              <div
                key={day}
                className="flex h-[14px] items-center text-[10px] text-muted-foreground"
              >
                {i % 2 === 0 ? day : ""}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex gap-[3px] overflow-hidden">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((date, dIdx) => {
                  const count = getCellIntensity(date);
                  const today = isToday(date);
                  return (
                    <div
                      key={dIdx}
                      className={`h-[14px] w-[14px] rounded-[3px] transition-colors cursor-pointer ${getCellColor(count, today)}`}
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredDay({
                          date,
                          count,
                          x: rect.left + rect.width / 2,
                          y: rect.top,
                        });
                      }}
                      onMouseLeave={() => setHoveredDay(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Tooltip */}
        {hoveredDay && (
          <div
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-lg"
            style={{ left: hoveredDay.x, top: hoveredDay.y - 8 }}
          >
            <p className="font-medium">
              {hoveredDay.count === 0
                ? "No posts"
                : `${hoveredDay.count} post${hoveredDay.count > 1 ? "s" : ""}`}
            </p>
            <p className="text-muted-foreground">
              {format(hoveredDay.date, "EEEE, MMM d, yyyy")}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-[10px] w-[10px] rounded-[2px] bg-secondary" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-primary/30" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-primary/60" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-primary" />
          </div>
          <span>More</span>
        </div>

        {weekStreak > 0 && (
          <div className="flex items-center gap-1 text-xs font-medium text-primary">
            <TrendingUp className="h-3 w-3" />
            {weekStreak} week streak
          </div>
        )}
      </div>
    </div>
  );
}
