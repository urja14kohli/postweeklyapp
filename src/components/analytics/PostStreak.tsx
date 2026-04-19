import { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import type { Plan } from "@/hooks/use-brand-data";
import {
  startOfWeek,
  endOfWeek,
  eachWeekOfInterval,
  eachDayOfInterval,
  format,
  subWeeks,
  isToday,
  isSameDay,
  parseISO,
} from "date-fns";

interface PostStreakProps {
  plans: Plan[];
  weekStreak: number;
  totalPosts: number;
}

const WEEKS_TO_SHOW = 16;

export default function PostStreak({
  plans,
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

    const weekStarts = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 });

    const postsByDate = new Map<string, number>();
    plans.forEach((plan) => {
      plan.posts.forEach((post) => {
        const key = format(parseISO(post.scheduledAt), "yyyy-MM-dd");
        postsByDate.set(key, (postsByDate.get(key) || 0) + 1);
      });
    });

    const allWeeks = weekStarts.map((ws) => {
      const we = endOfWeek(ws, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: ws, end: we });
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
  }, [plans]);

  function getCellColor(count: number, today: boolean): string {
    if (today && count === 0) return "bg-foreground/5 ring-1 ring-foreground/15";
    if (count === 0) return "bg-secondary";
    if (count === 1) return "bg-foreground/20";
    if (count === 2) return "bg-foreground/45";
    return "bg-foreground/75";
  }

  const activeDays = Array.from(postMap.values()).filter((v) => v > 0).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] font-medium">Posting activity</p>
          <p className="text-[11px] text-muted-foreground">
            {format(rangeStart, "MMM d")} – {format(rangeEnd, "MMM d, yyyy")}
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="text-xl font-semibold">{weekStreak}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              Streak
            </p>
          </div>
          <div className="h-8 w-px bg-border/60" />
          <div className="text-right">
            <p className="text-xl font-semibold">{totalPosts}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              Posts
            </p>
          </div>
          <div className="h-8 w-px bg-border/60" />
          <div className="text-right">
            <p className="text-xl font-semibold">{activeDays}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              Active
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="ml-8 flex">
          {monthLabels.map((m, i) => (
            <div
              key={i}
              className="text-[10px] text-muted-foreground"
              style={{ position: "absolute", left: `${m.colIndex * 18 + 32}px` }}
            >
              {m.label}
            </div>
          ))}
        </div>

        <div className="mt-5 flex gap-0">
          <div className="flex w-8 shrink-0 flex-col gap-[3px] pr-1 pt-0">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
              (day, i) => (
                <div
                  key={day}
                  className="flex h-[14px] items-center text-[10px] text-muted-foreground"
                >
                  {i % 2 === 0 ? day : ""}
                </div>
              )
            )}
          </div>

          <div className="flex gap-[3px] overflow-hidden">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((date, dIdx) => {
                  const count =
                    postMap.get(format(date, "yyyy-MM-dd")) || 0;
                  const today = isToday(date);
                  return (
                    <div
                      key={dIdx}
                      className={`h-[14px] w-[14px] rounded-[3px] transition-colors cursor-pointer ${getCellColor(count, today)}`}
                      onMouseEnter={(e) => {
                        const rect =
                          e.currentTarget.getBoundingClientRect();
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

        {hoveredDay && (
          <div
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-border/60 bg-white px-2.5 py-1.5 text-[11px] shadow-md"
            style={{ left: hoveredDay.x, top: hoveredDay.y - 8 }}
          >
            <p className="font-medium">
              {hoveredDay.count === 0
                ? "No posts"
                : `${hoveredDay.count} post${hoveredDay.count > 1 ? "s" : ""}`}
            </p>
            <p className="text-muted-foreground">
              {format(hoveredDay.date, "EEE, MMM d")}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-[10px] w-[10px] rounded-[2px] bg-secondary" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-foreground/20" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-foreground/45" />
            <div className="h-[10px] w-[10px] rounded-[2px] bg-foreground/75" />
          </div>
          <span>More</span>
        </div>

        {weekStreak > 0 && (
          <div className="flex items-center gap-1 text-[11px] font-medium text-foreground">
            <TrendingUp className="h-3 w-3" />
            {weekStreak} week streak
          </div>
        )}
      </div>
    </div>
  );
}
