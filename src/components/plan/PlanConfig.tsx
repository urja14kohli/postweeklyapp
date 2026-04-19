import { useState } from "react";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product, GeneratePlanInput, Plan } from "@/hooks/use-brand-data";

interface PlanConfigProps {
  products: Product[];
  onGenerate: (input: GeneratePlanInput) => void;
  isLoading: boolean;
  existingPlan?: Plan | null;
}

const FREQUENCIES = [
  { id: "3_per_week" as const, label: "3 per week", sub: "Mon, Wed, Fri", posts: "3 posts" },
  { id: "5_per_week" as const, label: "5 per week", sub: "Weekdays", posts: "5 posts" },
  { id: "daily" as const, label: "Daily", sub: "Every day", posts: "7 posts" },
  { id: "twice_daily" as const, label: "Twice daily", sub: "Morning + evening", posts: "14 posts" },
];

const GOALS = [
  { id: "stay_consistent" as const, label: "Stay consistent", sub: "Balanced content mix" },
  { id: "launch_product" as const, label: "Launch a product", sub: "Heavy product focus" },
  { id: "increase_sales" as const, label: "Drive sales", sub: "Offers + social proof" },
  { id: "build_brand" as const, label: "Build brand", sub: "Story + lifestyle" },
];

const WEEKS = [
  { id: 1 as const, label: "1 week", sub: "This week" },
  { id: 2 as const, label: "2 weeks", sub: "This + next week" },
];

export default function PlanConfig({ products, onGenerate, isLoading, existingPlan }: PlanConfigProps) {
  const [selectedProducts, setSelectedProducts] = useState<string[]>(
    existingPlan
      ? products.filter((p) => existingPlan.posts.some((post) => post.productId === p.id)).map((p) => p.id)
      : products.map((p) => p.id)
  );
  const [frequency, setFrequency] = useState<GeneratePlanInput["frequency"]>(
    (existingPlan?.frequency as GeneratePlanInput["frequency"]) || "5_per_week"
  );
  const [goal, setGoal] = useState<GeneratePlanInput["goal"]>(
    (existingPlan?.goal as GeneratePlanInput["goal"]) || "stay_consistent"
  );
  const [focusProductId, setFocusProductId] = useState<string | undefined>(
    existingPlan?.focusProductId || undefined
  );
  const [weeks, setWeeks] = useState<1 | 2>(
    (existingPlan?.weeks as 1 | 2) || 1
  );

  function toggleProduct(id: string) {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
    if (focusProductId === id) setFocusProductId(undefined);
  }

  function toggleFocus(id: string) {
    if (!selectedProducts.includes(id)) {
      setSelectedProducts((prev) => [...prev, id]);
    }
    setFocusProductId((prev) => (prev === id ? undefined : id));
  }

  function handleGenerate() {
    if (selectedProducts.length === 0) return;
    onGenerate({
      productIds: selectedProducts,
      frequency,
      goal,
      focusProductId,
      weeks,
    });
  }

  const canGenerate = selectedProducts.length > 0 && !isLoading;
  const selectedFreq = FREQUENCIES.find((f) => f.id === frequency);
  const totalPostsEstimate = frequency === "twice_daily" ? 14 * weeks : frequency === "daily" ? 7 * weeks : frequency === "5_per_week" ? 5 * weeks : 3 * weeks;

  return (
    <div className="space-y-10">
      {/* Step 1: Products */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">1</span>
          <div>
            <h2 className="text-[14px] font-semibold">Products to feature</h2>
            <p className="text-[12px] text-muted-foreground">
              Double-click to set a focus product
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => {
            const selected = selectedProducts.includes(product.id);
            const focused = focusProductId === product.id;
            return (
              <button
                key={product.id}
                onClick={() => toggleProduct(product.id)}
                onDoubleClick={() => toggleFocus(product.id)}
                className={cn(
                  "relative overflow-hidden rounded-2xl border-2 text-left transition-all",
                  selected
                    ? focused
                      ? "border-primary bg-primary/[0.03] shadow-sm"
                      : "border-foreground bg-foreground/[0.02] shadow-sm"
                    : "border-border/60 opacity-50 hover:opacity-70"
                )}
              >
                <div className="aspect-[4/3] overflow-hidden bg-secondary">
                  {product.images[0] ? (
                    <img
                      src={product.images[0].url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[12px] text-muted-foreground">
                      No image
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-[13px] font-medium truncate">{product.name}</p>
                  {focused && (
                    <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                      Focus product — 60% of posts
                    </span>
                  )}
                </div>
                {selected && (
                  <div className={cn(
                    "absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full",
                    focused ? "bg-primary" : "bg-foreground"
                  )}>
                    <Check className="h-3 w-3 text-background" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Frequency */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">2</span>
          <div>
            <h2 className="text-[14px] font-semibold">Posting frequency</h2>
            <p className="text-[12px] text-muted-foreground">
              How often do you want to post?
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FREQUENCIES.map((f) => (
            <button
              key={f.id}
              onClick={() => setFrequency(f.id)}
              className={cn(
                "rounded-xl border-2 px-4 py-3.5 text-left transition-all",
                frequency === f.id
                  ? "border-foreground bg-foreground/[0.03] shadow-sm"
                  : "border-border/60 hover:border-border"
              )}
            >
              <p className="text-[13px] font-medium">{f.label}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{f.sub}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-1">{f.posts}/week</p>
            </button>
          ))}
        </div>
      </section>

      {/* Step 3: Duration */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">3</span>
          <div>
            <h2 className="text-[14px] font-semibold">Duration</h2>
            <p className="text-[12px] text-muted-foreground">
              Plan ahead for one or two weeks
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {WEEKS.map((w) => (
            <button
              key={w.id}
              onClick={() => setWeeks(w.id)}
              className={cn(
                "rounded-xl border-2 px-4 py-3.5 text-left transition-all",
                weeks === w.id
                  ? "border-foreground bg-foreground/[0.03] shadow-sm"
                  : "border-border/60 hover:border-border"
              )}
            >
              <p className="text-[13px] font-medium">{w.label}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{w.sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Step 4: Goal */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">4</span>
          <div>
            <h2 className="text-[14px] font-semibold">Content goal</h2>
            <p className="text-[12px] text-muted-foreground">
              This shapes the type of posts we create for you
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GOALS.map((g) => (
            <button
              key={g.id}
              onClick={() => setGoal(g.id)}
              className={cn(
                "rounded-xl border-2 px-4 py-3.5 text-left transition-all",
                goal === g.id
                  ? "border-foreground bg-foreground/[0.03] shadow-sm"
                  : "border-border/60 hover:border-border"
              )}
            >
              <p className="text-[13px] font-medium">{g.label}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{g.sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Generate CTA */}
      <div className="sticky bottom-0 -mx-6 border-t border-border/40 bg-background/95 backdrop-blur-sm px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{totalPostsEstimate} posts</span>
            {" "}across {weeks === 1 ? "1 week" : "2 weeks"}
            {" · "}{selectedProducts.length} product{selectedProducts.length !== 1 ? "s" : ""}
          </div>
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="flex items-center gap-2 rounded-xl bg-foreground px-6 py-2.5 text-[13px] font-medium text-background transition-all hover:bg-foreground/90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Create plan
          </button>
        </div>
      </div>
    </div>
  );
}
