import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ArrowRight } from "lucide-react";
import { useCreateBrand } from "@/hooks/use-brand-data";

export default function BrandSetupForm() {
  const navigate = useNavigate();
  const createBrand = useCreateBrand();
  const [name, setName] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    createBrand.mutate(
      { name: name.trim() },
      { onSuccess: () => navigate("/dashboard") }
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <input
          placeholder="Your brand name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
          className="w-full rounded-2xl border-2 border-border/60 bg-white px-5 py-4 text-[16px] font-medium text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-foreground/20 transition-colors"
        />
        <p className="text-[12px] text-muted-foreground px-1">
          You can change this anytime in settings
        </p>
      </div>

      <button
        type="submit"
        disabled={createBrand.isPending || !name.trim()}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-foreground py-3.5 text-[14px] font-semibold text-background transition-all hover:bg-foreground/90 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {createBrand.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            Continue
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
