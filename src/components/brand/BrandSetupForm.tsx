import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useCreateBrand } from "@/hooks/use-brand-data";

const TONES = ["Professional", "Casual", "Luxury", "Playful", "Minimalist"];

export default function BrandSetupForm() {
  const navigate = useNavigate();
  const createBrand = useCreateBrand();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tone, setTone] = useState("Professional");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name) return;

    createBrand.mutate(
      { name, description: description || undefined, tone },
      { onSuccess: () => navigate("/dashboard") }
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="brand-name">
          Brand Name <span className="text-primary">*</span>
        </Label>
        <Input
          id="brand-name"
          placeholder="e.g., Perfero"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="brand-desc">Description (optional)</Label>
        <Textarea
          id="brand-desc"
          placeholder="Brief description of your brand..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label>Brand Tone</Label>
        <div className="flex flex-wrap gap-2">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                tone === t
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={createBrand.isPending || !name}
      >
        {createBrand.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          "Get Started"
        )}
      </Button>
    </form>
  );
}
