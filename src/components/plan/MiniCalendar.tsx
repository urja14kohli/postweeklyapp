import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  isSameDay,
  parseISO,
} from "date-fns";
import { Check } from "lucide-react";
import type { Plan, Post } from "@/hooks/use-brand-data";
import { cn } from "@/lib/utils";

interface MiniCalendarProps {
  plan: Plan;
}

export default function MiniCalendar({ plan }: MiniCalendarProps) {
  const start = startOfWeek(new Date(plan.startDate), { weekStartsOn: 1 });
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });

  function getPostsForDay(date: Date): Post[] {
    return plan.posts.filter((p) => isSameDay(parseISO(p.scheduledAt), date));
  }

  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((date) => {
        const postsForDay = getPostsForDay(date);
        const today = isToday(date);
        const allApproved =
          postsForDay.length > 0 &&
          postsForDay.every((p) => p.status === "approved");

        return (
          <div
            key={date.toISOString()}
            className={cn(
              "rounded-xl p-2.5 text-center transition-colors",
              today ? "bg-primary/[0.06]" : "bg-secondary/40"
            )}
          >
            <p className="text-[10px] font-medium text-muted-foreground uppercase">
              {format(date, "EEE")}
            </p>
            <p
              className={cn(
                "text-[14px] font-semibold mt-0.5",
                today ? "text-primary" : "text-foreground"
              )}
            >
              {format(date, "d")}
            </p>
            <div className="mt-2 flex justify-center gap-1">
              {postsForDay.length === 0 ? (
                <div className="h-1.5 w-1.5 rounded-full bg-border" />
              ) : (
                postsForDay.map((post) => (
                  <div
                    key={post.id}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-colors",
                      post.status === "approved"
                        ? "bg-green-500"
                        : "bg-foreground/30"
                    )}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
