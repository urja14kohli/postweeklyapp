import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Check, Loader2, Upload, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useUpdateBrand,
  useCreateProduct,
  useGeneratePlan,
  type Brand,
  type GeneratePlanInput,
} from "@/hooks/use-brand-data";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const TOTAL_STEPS = 4;

// ─── Step 1: Visual vibes ────────────────────────────────────────────────────
const VIBES = [
  {
    id: "Premium minimal",
    label: "Minimal",
    desc: "Clean lines, white space, quiet luxury",
    bg: "bg-gradient-to-br from-stone-50 to-stone-100",
    border: "border-stone-200",
    sample: "Less is more. Let the product speak.",
  },
  {
    id: "Warm friendly",
    label: "Warm",
    desc: "Cozy tones, golden light, approachable",
    bg: "bg-gradient-to-br from-amber-50 to-orange-50",
    border: "border-amber-200",
    sample: "Made with love, meant for your everyday.",
  },
  {
    id: "Bold edgy",
    label: "Bold",
    desc: "High contrast, strong type, unapologetic",
    bg: "bg-gradient-to-br from-violet-50 to-fuchsia-50",
    border: "border-violet-200",
    sample: "Not for everyone. And that's the point.",
  },
  {
    id: "Playful",
    label: "Playful",
    desc: "Bright colors, fun energy, expressive",
    bg: "bg-gradient-to-br from-pink-50 to-rose-50",
    border: "border-pink-200",
    sample: "Life's too short for boring products.",
  },
  {
    id: "Clean clinical",
    label: "Clinical",
    desc: "Precise, trustworthy, science-backed",
    bg: "bg-gradient-to-br from-sky-50 to-cyan-50",
    border: "border-sky-200",
    sample: "Tested. Proven. Trusted by thousands.",
  },
  {
    id: "Traditional heritage",
    label: "Heritage",
    desc: "Earthy, handcrafted, story-rich",
    bg: "bg-gradient-to-br from-yellow-50 to-amber-50",
    border: "border-yellow-200",
    sample: "Rooted in tradition, made for today.",
  },
];

// ─── Step 3: Frequencies ──────────────────────────────────────────────────────
const FREQUENCIES: { id: GeneratePlanInput["frequency"]; label: string; sub: string; detail: string }[] = [
  { id: "3_per_week", label: "3 per week", sub: "Mon, Wed, Fri", detail: "Great for starting out" },
  { id: "5_per_week", label: "5 per week", sub: "Weekdays", detail: "Consistent daily presence" },
  { id: "daily", label: "Daily", sub: "7 days a week", detail: "Full week coverage" },
  { id: "twice_daily", label: "Twice daily", sub: "Morning + evening", detail: "Maximum visibility" },
];

const GOALS: { id: NonNullable<GeneratePlanInput["goal"]>; label: string; sub: string }[] = [
  { id: "stay_consistent", label: "Stay consistent", sub: "Balanced content" },
  { id: "launch_product", label: "Launch product", sub: "Product heavy" },
  { id: "increase_sales", label: "Drive sales", sub: "Offers + proof" },
  { id: "build_brand", label: "Build brand", sub: "Story + lifestyle" },
];

const LANGUAGES = [
  { id: "English", label: "English" },
  { id: "Hinglish", label: "Hinglish" },
  { id: "Hindi", label: "Hindi" },
  { id: "Global English", label: "Global" },
];

// ─── Types ────────────────────────────────────────────────────────────────────
interface FormState {
  brandVibe: string;
  websiteUrl: string;
  captionLanguage: string;
  productName: string;
  productDescription: string;
  frequency: GeneratePlanInput["frequency"];
  goal: GeneratePlanInput["goal"];
}

interface BrandOnboardingProps {
  brand: Brand;
  onComplete: () => void;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function BrandOnboarding({ brand, onComplete }: BrandOnboardingProps) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const updateBrand = useUpdateBrand(brand.id);
  const createProduct = useCreateProduct(brand.id);
  const generatePlan = useGeneratePlan(brand.id);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    brandVibe: brand.brandVibe || "",
    websiteUrl: brand.websiteUrl || "",
    captionLanguage: brand.captionLanguage || "English",
    productName: "",
    productDescription: "",
    frequency: "5_per_week",
    goal: "stay_consistent",
  });
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [finishing, setFinishing] = useState(false);
  const [finishPhase, setFinishPhase] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function updateForm<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function next() {
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1);
  }
  function back() {
    if (step > 0) setStep((s) => s - 1);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const remaining = 5 - images.length;
    const toAdd = files.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...toAdd]);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  }

  async function finish() {
    const productName = form.productName.trim();
    const productDescription = form.productDescription.trim();

    if (!productName) {
      toast.error("Add a product name", {
        description: "Go back to step 3 and enter what you're selling.",
      });
      setStep(2);
      return;
    }
    if (productName.length > 100) {
      toast.error("Product name is too long", { description: "Keep it under 100 characters." });
      setStep(2);
      return;
    }
    if (productDescription.length > 500) {
      toast.error("Description is too long", { description: "Keep it under 500 characters." });
      setStep(2);
      return;
    }

    setFinishing(true);

    try {
      // 1. Save brand preferences (don't mark onboarding done until everything succeeds)
      setFinishPhase("Saving your preferences...");
      await updateBrand.mutateAsync({
        brandVibe: form.brandVibe || undefined,
        captionLanguage: form.captionLanguage || undefined,
        websiteUrl: form.websiteUrl || undefined,
      });

      // 2. Create product
      setFinishPhase("Setting up your product...");
      const product = await createProduct.mutateAsync({
        name: productName,
        description: productDescription || undefined,
      });

      // 3. Upload product images
      if (images.length > 0) {
        setFinishPhase("Uploading images...");
        for (const img of images) {
          const formData = new FormData();
          formData.append("image", img.file);
          await fetch(`/api/product-images/upload/${product.id}`, {
            method: "POST",
            credentials: "include",
            body: formData,
          });
        }
      }

      // 4. Generate first plan
      setFinishPhase("Creating your first content plan...");
      await qc.invalidateQueries({ queryKey: ["products", brand.id] });
      await generatePlan.mutateAsync({
        productIds: [product.id],
        frequency: form.frequency,
        goal: form.goal,
        weeks: 1,
      });

      // 5. Mark onboarding complete and save posting cadence
      await updateBrand.mutateAsync({
        onboardingCompletedAt: new Date().toISOString(),
        onboardingComplete: true,
        postingFrequency: form.frequency,
        postingGoal: form.goal,
      });

      // 6. Done — navigate to plan
      setFinishPhase("Your week is ready");
      await qc.invalidateQueries({ queryKey: ["brands"] });
      await qc.invalidateQueries({ queryKey: ["plan"] });

      images.forEach((img) => URL.revokeObjectURL(img.preview));

      setTimeout(() => {
        onComplete();
        navigate("/plan");
      }, 1200);
    } catch (err) {
      console.error("Onboarding finish error:", err);
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error("Couldn't finish setup", { description: message });
      setFinishing(false);
      setFinishPhase("");
    }
  }

  const canContinue = [
    !!form.brandVibe,
    true, // brand context step is optional
    !!form.productName.trim(),
    !!form.productName.trim(), // re-check product name on the final step
  ][step] ?? true;

  const isFinalStep = step === TOTAL_STEPS - 1;
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  // Finishing screen
  if (finishing) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
        <div className="flex flex-col items-center text-center space-y-5 max-w-xs">
          {finishPhase === "Your week is ready" ? (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-green-50">
                <Check className="h-7 w-7 text-green-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">Your week is ready</p>
                <p className="text-[13px] text-muted-foreground mt-1.5">
                  Opening your content plan...
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary">
                <Loader2 className="h-6 w-6 text-foreground animate-spin" />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-foreground">Setting things up</p>
                <p className="text-[13px] text-muted-foreground mt-1">
                  {finishPhase}
                </p>
              </div>
              <div className="w-48 h-1 rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-foreground/40 rounded-full animate-pulse" style={{ width: "60%" }} />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white overflow-y-auto">
      <div className="w-full max-w-2xl px-6 py-10">
        {/* Progress */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-[12px] font-medium text-muted-foreground">
              Step {step + 1} of {TOTAL_STEPS}
            </p>
          </div>
          <div className="h-1 rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-foreground transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="min-h-[440px]">
          {step === 0 && <StepVibe selected={form.brandVibe} onSelect={(v) => { updateForm("brandVibe", v); setTimeout(next, 300); }} />}
          {step === 1 && (
            <StepContext
              websiteUrl={form.websiteUrl}
              language={form.captionLanguage}
              onWebsiteChange={(v) => updateForm("websiteUrl", v)}
              onLanguageChange={(v) => updateForm("captionLanguage", v)}
            />
          )}
          {step === 2 && (
            <StepProduct
              name={form.productName}
              description={form.productDescription}
              images={images}
              fileRef={fileRef}
              onNameChange={(v) => updateForm("productName", v)}
              onDescChange={(v) => updateForm("productDescription", v)}
              onFileSelect={handleFileSelect}
              onRemoveImage={removeImage}
            />
          )}
          {step === 3 && (
            <StepFrequency
              frequency={form.frequency}
              goal={form.goal}
              onFrequencyChange={(v) => updateForm("frequency", v)}
              onGoalChange={(v) => updateForm("goal", v)}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-6 border-t border-border/40 mt-8">
          <div>
            {step > 0 && (
              <button
                onClick={back}
                className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>

          {step > 0 && (
            <button
              onClick={isFinalStep ? finish : next}
              disabled={!canContinue}
              className={cn(
                "flex items-center gap-2 rounded-xl px-6 py-2.5 text-[13px] font-semibold transition-all",
                canContinue
                  ? "bg-foreground text-background hover:bg-foreground/90"
                  : "bg-secondary text-muted-foreground cursor-not-allowed"
              )}
            >
              {isFinalStep ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Create my plan
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Step 1: Brand Vibe (visual) ─────────────────────────────────────────────
function StepVibe({ selected, onSelect }: { selected: string; onSelect: (v: string) => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">What's your brand's vibe?</h2>
        <p className="text-[14px] text-muted-foreground mt-1">
          Pick the one that feels closest. This shapes your content.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {VIBES.map((v) => {
          const active = selected === v.id;
          return (
            <button
              key={v.id}
              onClick={() => onSelect(v.id)}
              className={cn(
                "relative rounded-2xl border-2 p-5 text-left transition-all",
                v.bg,
                active ? "border-foreground shadow-sm" : `${v.border} hover:border-foreground/30`
              )}
            >
              <p className="text-[14px] font-semibold text-foreground">{v.label}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{v.desc}</p>
              <p className="text-[11px] text-foreground/40 mt-3 italic leading-relaxed">
                "{v.sample}"
              </p>
              {active && (
                <div className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-foreground">
                  <Check className="h-3 w-3 text-background" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: Brand Context ───────────────────────────────────────────────────
function StepContext({
  websiteUrl,
  language,
  onWebsiteChange,
  onLanguageChange,
}: {
  websiteUrl: string;
  language: string;
  onWebsiteChange: (v: string) => void;
  onLanguageChange: (v: string) => void;
}) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">A bit about your brand</h2>
        <p className="text-[14px] text-muted-foreground mt-1">
          Optional — helps us write better captions for you
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-[13px] font-medium text-foreground">Website</label>
        <input
          type="url"
          value={websiteUrl}
          onChange={(e) => onWebsiteChange(e.target.value)}
          placeholder="https://yourbrand.com"
          className="w-full rounded-xl border-2 border-border/60 bg-white px-4 py-3 text-[14px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/20 transition-colors"
        />
        <p className="text-[11px] text-muted-foreground">
          We'll use this to understand your brand better
        </p>
      </div>

      <div className="space-y-3">
        <label className="text-[13px] font-medium text-foreground">Caption language</label>
        <div className="flex gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => onLanguageChange(l.id)}
              className={cn(
                "rounded-xl border-2 px-4 py-2.5 text-[13px] font-medium transition-all",
                language === l.id
                  ? "border-foreground bg-foreground/[0.03]"
                  : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Step 3: First Product ───────────────────────────────────────────────────
function StepProduct({
  name,
  description,
  images,
  fileRef,
  onNameChange,
  onDescChange,
  onFileSelect,
  onRemoveImage,
}: {
  name: string;
  description: string;
  images: { file: File; preview: string }[];
  fileRef: React.RefObject<HTMLInputElement>;
  onNameChange: (v: string) => void;
  onDescChange: (v: string) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (i: number) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Add your first product</h2>
        <p className="text-[14px] text-muted-foreground mt-1">
          We'll create your first content plan around this
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-[13px] font-medium text-foreground">Product name</label>
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="e.g., Rose Gold Serum"
          maxLength={100}
          autoFocus
          className="w-full rounded-xl border-2 border-border/60 bg-white px-4 py-3 text-[14px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/20 transition-colors"
        />
      </div>

      <div className="space-y-2">
        <label className="text-[13px] font-medium text-foreground">
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          value={description}
          onChange={(e) => onDescChange(e.target.value)}
          placeholder="What makes this product special?"
          maxLength={500}
          rows={2}
          className="w-full rounded-xl border-2 border-border/60 bg-white px-4 py-3 text-[14px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/20 transition-colors resize-none"
        />
      </div>

      <div className="space-y-2">
        <label className="text-[13px] font-medium text-foreground">
          Product photos <span className="font-normal text-muted-foreground">(optional)</span>
        </label>

        {images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {images.map((img, i) => (
              <div key={i} className="group relative h-20 w-20 overflow-hidden rounded-xl">
                <img src={img.preview} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => onRemoveImage(i)}
                  className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <X className="h-4 w-4 text-white" />
                </button>
              </div>
            ))}
          </div>
        )}

        {images.length < 5 && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/60 py-8 text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            <Upload className="h-5 w-5" />
            <span className="text-[13px] font-medium">
              {images.length === 0 ? "Upload product photos" : "Add more"}
            </span>
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          onChange={onFileSelect}
          className="hidden"
        />
        <p className="text-[11px] text-muted-foreground">
          Better photos = better AI-generated content. You can add more later.
        </p>
      </div>
    </div>
  );
}

// ─── Step 4: Frequency + Goal ────────────────────────────────────────────────
function StepFrequency({
  frequency,
  goal,
  onFrequencyChange,
  onGoalChange,
}: {
  frequency: GeneratePlanInput["frequency"];
  goal: GeneratePlanInput["goal"];
  onFrequencyChange: (v: GeneratePlanInput["frequency"]) => void;
  onGoalChange: (v: GeneratePlanInput["goal"]) => void;
}) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">How often do you want to post?</h2>
        <p className="text-[14px] text-muted-foreground mt-1">
          We'll plan your content around this schedule
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {FREQUENCIES.map((f) => (
          <button
            key={f.id}
            onClick={() => onFrequencyChange(f.id)}
            className={cn(
              "rounded-2xl border-2 px-5 py-4 text-left transition-all",
              frequency === f.id
                ? "border-foreground bg-foreground/[0.03] shadow-sm"
                : "border-border/60 hover:border-border"
            )}
          >
            <p className="text-[14px] font-semibold">{f.label}</p>
            <p className="text-[12px] text-muted-foreground mt-0.5">{f.sub}</p>
            <p className="text-[11px] text-muted-foreground/60 mt-1">{f.detail}</p>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-[13px] font-medium text-foreground">Content goal</p>
          <p className="text-[12px] text-muted-foreground">
            This shapes the mix of content we create
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GOALS.map((g) => (
            <button
              key={g.id}
              onClick={() => onGoalChange(g.id)}
              className={cn(
                "rounded-xl border-2 px-3.5 py-3 text-left transition-all",
                goal === g.id
                  ? "border-foreground bg-foreground/[0.03]"
                  : "border-border/60 hover:border-border"
              )}
            >
              <p className="text-[12px] font-medium">{g.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{g.sub}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
