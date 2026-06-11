import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight, Calendar } from "lucide-react";
import {
  useActiveBrand,
  useCurrentPlan,
  useDashboardStats,
} from "@/hooks/use-brand-data";
import PostStreak from "@/components/analytics/PostStreak";
import PostQueue from "@/components/plan/PostQueue";

export default function Dashboard() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const stats = useDashboardStats(brand?.id);
  const { data: currentPlan } = useCurrentPlan(brand?.id);

  if (!brand) return null;

  const hasPlan = !!currentPlan;
  const approvedCount = currentPlan?.posts.filter((p) => p.status === "approved").length || 0;
  const totalPosts = currentPlan?.posts.length || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-foreground">
          {brand.name}
        </h1>
        <p className="text-[13px] text-muted-foreground mt-0.5">
          {hasPlan
            ? `${approvedCount} of ${totalPosts} posts approved this week`
            : "No content plan for this week yet"
          }
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            Products
          </p>
          <p className="text-2xl font-semibold mt-1">{stats.productsCount}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            This week
          </p>
          <p className="text-2xl font-semibold mt-1">{stats.postsThisWeek}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            Approved
          </p>
          <p className="text-2xl font-semibold mt-1">{stats.approvedThisWeek}</p>
        </div>
      </div>

      {/* Queue or create plan CTA */}
      {hasPlan && currentPlan ? (
        <div className="rounded-2xl border border-border/60 bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[14px] font-semibold">Content queue</p>
            <button
              onClick={() => navigate("/schedule")}
              className="flex items-center gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View schedule <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <PostQueue plan={currentPlan} brand={brand} compact />
        </div>
      ) : (
        <button
          onClick={() => navigate("/plan")}
          className="w-full flex items-center justify-between rounded-2xl border-2 border-dashed border-border/60 bg-card p-6 text-left transition-all hover:border-border hover:bg-secondary/20"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary">
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-[14px] font-medium">Create this week's plan</p>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                Choose products, frequency, and goals
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </button>
      )}

      {/* Streak */}
      <div className="rounded-2xl border border-border/60 bg-card p-5">
        <PostStreak
          plans={stats.plans}
          weekStreak={stats.weekStreak}
          totalPosts={stats.totalPosts}
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => navigate("/products")}
          className="flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 text-left transition-colors hover:bg-secondary/20"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary">
              <Plus className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <p className="text-[13px] font-medium">Add product</p>
              <p className="text-[11px] text-muted-foreground">Upload images</p>
            </div>
          </div>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        <button
          onClick={() => navigate("/plan")}
          className="flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 text-left transition-colors hover:bg-secondary/20"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[13px] font-medium">
                {hasPlan ? "View plan" : "Create plan"}
              </p>
              <p className="text-[11px] text-muted-foreground">This week's content</p>
            </div>
          </div>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
}
