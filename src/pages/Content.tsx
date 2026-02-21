import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Plus,
  Wand2,
  LayoutGrid,
  Calendar as CalendarIcon,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useActiveBrand,
  useProducts,
  useCurrentBatch,
  useGenerateBatch,
  useDeleteBatch,
} from "@/hooks/use-brand-data";
import WeeklyView from "@/components/content/WeeklyView";
import CalendarView from "@/components/content/CalendarView";
import GenerateButton from "@/components/content/GenerateButton";

export default function Content() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const { data: currentBatch, isLoading: batchLoading } = useCurrentBatch(brand?.id);
  const generateBatch = useGenerateBatch(brand?.id);
  const deleteBatch = useDeleteBatch(brand?.id);
  const [view, setView] = useState<"cards" | "calendar">("cards");
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    if (!currentBatch) return;
    setRegenerating(true);
    try {
      await deleteBatch.mutateAsync(currentBatch.id);
      generateBatch.mutate();
    } catch {
      setRegenerating(false);
    }
  };

  const isGenerating = generateBatch.isPending || regenerating;
  if (!generateBatch.isPending && regenerating && !deleteBatch.isPending) {
    setRegenerating(false);
  }

  if (!brand) return null;

  const hasProducts = (products?.length || 0) > 0;
  const hasBatch = !!currentBatch;
  const approvedCount = currentBatch?.posts.filter((p) => p.status === "approved").length || 0;
  const totalPosts = currentBatch?.posts.length || 0;

  if (!hasProducts) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Content</h1>
          <p className="text-sm text-muted-foreground">Generate and manage your posts</p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-16 gradient-border">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
            <Package className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">Add products first</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You need at least one product to create posts.
          </p>
          <Button
            onClick={() => navigate("/products")}
            className="mt-4"
            variant="outline"
          >
            <Plus className="h-4 w-4" /> Add product
          </Button>
        </div>
      </div>
    );
  }

  if (!hasBatch && !batchLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Content</h1>
          <p className="text-sm text-muted-foreground">Generate and manage your posts</p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-16 gradient-border">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/20">
            <Wand2 className="h-6 w-6 text-accent" />
          </div>
          <h3 className="text-lg font-semibold">Create your posts</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a week of Instagram posts with captions and visuals.
          </p>
          <GenerateButton
            onGenerate={() => generateBatch.mutate()}
            isLoading={generateBatch.isPending}
            className="mt-6"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Content</h1>
        <p className="text-sm text-muted-foreground">Generate and manage your posts</p>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">This Week's Content</h2>
          <p className="text-sm text-muted-foreground">
            {totalPosts} posts ready for your review
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-border bg-card p-1">
            <button
              onClick={() => setView("cards")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                view === "cards"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
            <button
              onClick={() => setView("calendar")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                view === "calendar"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <CheckCircle className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              {approvedCount} / {totalPosts} approved
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            disabled={isGenerating}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`} />
            Regenerate
          </Button>
        </div>
      </div>

      {currentBatch && (
        view === "cards" ? (
          <WeeklyView batch={currentBatch} />
        ) : (
          <CalendarView batch={currentBatch} />
        )
      )}
    </div>
  );
}
