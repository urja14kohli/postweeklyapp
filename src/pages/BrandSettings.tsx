import { useState, useEffect } from "react";
import { Globe, Loader2, Check, Save, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActiveBrand, useUpdateBrand, useIngestWebsite } from "@/hooks/use-brand-data";
import BrandOnboarding from "@/components/brand/BrandOnboarding";
import { cn } from "@/lib/utils";

const VIBES = [
    { id: "Premium minimal", label: "Premium minimal", desc: "Clean, quiet luxury" },
    { id: "Warm friendly", label: "Warm friendly", desc: "Cozy, approachable" },
    { id: "Bold edgy", label: "Bold edgy", desc: "Loud, daring, striking" },
    { id: "Playful", label: "Playful", desc: "Fun, expressive, joyful" },
    { id: "Clean clinical", label: "Clean clinical", desc: "Medical, precise, trusted" },
    { id: "Traditional heritage", label: "Traditional heritage", desc: "Roots, craft, authentic" },
];

const LANGUAGES = [
    { id: "English", label: "English", sub: "Standard" },
    { id: "Hinglish", label: "Hinglish", sub: "Hindi + English" },
    { id: "Hindi", label: "Hindi", sub: "हिन्दी" },
    { id: "Simple global English", label: "Global English", sub: "Clear & universal" },
];

const CTA_OPTIONS = [
    "Shop now",
    "Tap the link in bio",
    "DM us to know more",
    "Comment below",
    "Save this post",
    "Explore the full collection",
];

const LENGTH_MODES = [
    { id: "Short", label: "Short", sub: "60–80 words" },
    { id: "Medium", label: "Medium", sub: "80–120 words" },
];

function TagInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
    const tags = value.split(",").map((t) => t.trim()).filter(Boolean);
    const [input, setInput] = useState("");

    function addTag() {
        if (!input.trim()) return;
        onChange([...tags, input.trim()].join(", "));
        setInput("");
    }

    function removeTag(i: number) {
        onChange(tags.filter((_, idx) => idx !== i).join(", "));
    }

    return (
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-background px-3 py-2.5 min-h-[44px] focus-within:ring-1 focus-within:ring-primary transition-shadow">
            {tags.map((tag, i) => (
                <span key={i} className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium border border-border">
                    {tag}
                    <button onClick={() => removeTag(i)} className="text-muted-foreground hover:text-foreground transition-colors ml-0.5 leading-none">×</button>
                </span>
            ))}
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }}
                onBlur={addTag}
                placeholder={tags.length === 0 ? placeholder : "Add more..."}
                className="flex-1 min-w-[120px] bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none"
            />
        </div>
    );
}

// ─── Row layout: label on left, control on right ──────────────────────────────
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
    return (
        <div className="grid grid-cols-[220px_1fr] gap-8 items-start py-5 border-b border-border last:border-0">
            <div className="pt-0.5">
                <p className="text-sm font-medium">{label}</p>
                {hint && <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{hint}</p>}
            </div>
            <div>{children}</div>
        </div>
    );
}

function SectionHeader({ title, desc }: { title: string; desc?: string }) {
    return (
        <div className="pt-8 pb-3">
            <h2 className="text-base font-semibold">{title}</h2>
            {desc && <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>}
        </div>
    );
}

export default function BrandSettings() {
    const { brand, isLoading } = useActiveBrand();
    const updateBrand = useUpdateBrand(brand?.id);
    const ingestWebsite = useIngestWebsite(brand?.id);
    const [showOnboarding, setShowOnboarding] = useState(false);

    const [form, setForm] = useState({
        brandVibe: "",
        targetAudience: "",
        brandLocation: "",
        languageStyle: "English",
        ctaPreference: "",
        captionLengthMode: "Medium",
        avoidWords: "",
        brandKeywords: "",
        websiteUrl: "",
    });
    const [dirty, setDirty] = useState(false);
    const [ingesting, setIngesting] = useState(false);

    // Sync form from brand data (only on first load, not on every refetch)
    useEffect(() => {
        if (brand && !dirty) {
            setForm({
                brandVibe: brand.brandVibe || "",
                targetAudience: brand.targetAudience || "",
                brandLocation: brand.brandLocation || "",
                languageStyle: brand.languageStyle || "English",
                ctaPreference: brand.ctaPreference || "",
                captionLengthMode: brand.captionLengthMode || "Medium",
                avoidWords: brand.avoidWords || "",
                brandKeywords: brand.brandKeywords || "",
                websiteUrl: brand.websiteUrl || "",
            });
        }
    }, [brand]);

    function set<K extends keyof typeof form>(key: K, val: string) {
        setForm((f) => ({ ...f, [key]: val }));
        setDirty(true);
    }

    async function save() {
        await updateBrand.mutateAsync(form);
        setDirty(false);
    }

    async function analyzeWebsite() {
        if (!form.websiteUrl) return;
        if (form.websiteUrl !== brand?.websiteUrl) {
            await updateBrand.mutateAsync({ websiteUrl: form.websiteUrl });
        }
        setIngesting(true);
        try {
            await ingestWebsite.mutateAsync(form.websiteUrl);
        } finally {
            setIngesting(false);
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!brand) return null;

    return (
        <div className="space-y-0">
            {showOnboarding && brand && (
                <BrandOnboarding brand={brand} onComplete={() => setShowOnboarding(false)} />
            )}

            {/* Page header */}
            <div className="flex items-center justify-between pb-6 border-b border-border">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Brand Settings</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        The context that powers every caption. Keep this sharp.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setShowOnboarding(true)}
                        className="gap-2 text-sm"
                    >
                        <Wand2 className="h-3.5 w-3.5" />
                        Brand setup
                    </Button>
                    {dirty && (
                        <Button onClick={save} disabled={updateBrand.isPending} className="gap-2">
                            {updateBrand.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Save changes
                        </Button>
                    )}
                </div>
            </div>

            {/* ── Brand Profile ── */}
            <SectionHeader title="Brand Profile" desc="Core identity — shapes the tone, voice, and context of every caption." />

            <div className="rounded-xl border border-border divide-y divide-border bg-card">
                {/* Vibe */}
                <Row label="Brand vibe" hint="Emotional intensity and writing style.">
                    <div className="grid grid-cols-3 gap-2">
                        {VIBES.map((v) => (
                            <button
                                key={v.id}
                                onClick={() => set("brandVibe", v.id)}
                                className={cn(
                                    "rounded-lg border px-3.5 py-2.5 text-left transition-all",
                                    form.brandVibe === v.id
                                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                                        : "border-border hover:border-foreground/20"
                                )}
                            >
                                <p className="text-sm font-medium">{v.label}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{v.desc}</p>
                            </button>
                        ))}
                    </div>
                </Row>

                {/* Audience */}
                <Row label="Ideal customer" hint="Describe who you're selling to specifically.">
                    <textarea
                        value={form.targetAudience}
                        onChange={(e) => set("targetAudience", e.target.value)}
                        placeholder="e.g. Urban working women in Delhi, 25–35"
                        rows={2}
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                    />
                </Row>

                {/* Location */}
                <Row label="Primary market" hint="Prevents invented Western geographies in captions.">
                    <input
                        type="text"
                        value={form.brandLocation}
                        onChange={(e) => set("brandLocation", e.target.value)}
                        placeholder="e.g. Delhi, India"
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                </Row>

                {/* Language */}
                <Row label="Language style" hint="How captions sound culturally.">
                    <div className="flex gap-2 flex-wrap">
                        {LANGUAGES.map((l) => (
                            <button
                                key={l.id}
                                onClick={() => set("languageStyle", l.id)}
                                className={cn(
                                    "rounded-full border px-4 py-1.5 text-sm transition-all",
                                    form.languageStyle === l.id
                                        ? "border-primary bg-primary/10 text-primary font-medium"
                                        : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                                )}
                            >
                                {l.label} <span className="text-xs opacity-60">— {l.sub}</span>
                            </button>
                        ))}
                    </div>
                </Row>

                {/* CTA */}
                <Row label="Default call to action" hint="Used at the end of every caption.">
                    <div className="flex gap-2 flex-wrap">
                        {CTA_OPTIONS.map((c) => (
                            <button
                                key={c}
                                onClick={() => set("ctaPreference", c)}
                                className={cn(
                                    "rounded-full border px-3.5 py-1.5 text-sm transition-all",
                                    form.ctaPreference === c
                                        ? "border-primary bg-primary/10 text-primary font-medium"
                                        : "border-border text-muted-foreground hover:border-foreground/20"
                                )}
                            >
                                {c}
                            </button>
                        ))}
                    </div>
                </Row>

                {/* Caption length */}
                <Row label="Caption length">
                    <div className="flex gap-2">
                        {LENGTH_MODES.map((m) => (
                            <button
                                key={m.id}
                                onClick={() => set("captionLengthMode", m.id)}
                                className={cn(
                                    "flex-1 rounded-lg border py-3 text-center transition-all",
                                    form.captionLengthMode === m.id
                                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                                        : "border-border hover:border-foreground/20"
                                )}
                            >
                                <p className="text-sm font-semibold">{m.label}</p>
                                <p className="text-xs text-muted-foreground">{m.sub}</p>
                            </button>
                        ))}
                    </div>
                </Row>
            </div>

            {/* ── Smart Controls ── */}
            <SectionHeader
                title="Smart Controls"
                desc="Advanced settings — more detail here means more specific, differentiated captions."
            />

            <div className="rounded-xl border border-border divide-y divide-border bg-card">
                {/* Avoid words */}
                <Row label="Words to avoid" hint="The AI will never use these.">
                    <TagInput
                        value={form.avoidWords}
                        onChange={(v) => set("avoidWords", v)}
                        placeholder="luxury, Paris, sophisticated... press Enter"
                    />
                </Row>

                {/* Keywords */}
                <Row label="Keywords to weave in" hint="Seeded naturally into captions.">
                    <TagInput
                        value={form.brandKeywords}
                        onChange={(v) => set("brandKeywords", v)}
                        placeholder="organic, ayurvedic, chemical-free... press Enter"
                    />
                </Row>

                {/* Website */}
                <Row label="Website" hint="We'll extract your brand voice and product claims automatically.">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="url"
                                value={form.websiteUrl}
                                onChange={(e) => set("websiteUrl", e.target.value)}
                                placeholder="https://yourbrand.com"
                                className="w-full rounded-lg border border-border bg-background pl-9 pr-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>
                        <Button
                            onClick={analyzeWebsite}
                            disabled={!form.websiteUrl || ingesting || ingestWebsite.isPending}
                            variant="outline"
                            className="shrink-0"
                        >
                            {ingesting || ingestWebsite.isPending
                                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                : "Analyze"
                            }
                        </Button>
                    </div>

                    {brand.brandContextSummary && (
                        <div className="mt-3 rounded-lg border border-border bg-secondary/30 px-4 py-3 space-y-2">
                            <div className="flex items-center gap-1.5">
                                <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-500/20">
                                    <Check className="h-2 w-2 text-green-500" />
                                </div>
                                <p className="text-xs font-medium text-green-600 dark:text-green-400">Context extracted</p>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">{brand.brandContextSummary}</p>
                            {brand.brandKeywords && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                    {brand.brandKeywords.split(",").map((k) => k.trim()).filter(Boolean).slice(0, 8).map((k, i) => (
                                        <span key={i} className="rounded-full bg-secondary px-2 py-0.5 text-xs border border-border">{k}</span>
                                    ))}
                                </div>
                            )}
                            <button onClick={analyzeWebsite} disabled={ingesting} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                                Re-analyze →
                            </button>
                        </div>
                    )}
                </Row>
            </div>

            {/* Sticky save bar */}
            {dirty && (
                <div className="sticky bottom-4 mt-6 flex items-center justify-between rounded-xl border border-border bg-card/95 backdrop-blur-sm px-5 py-3 shadow-lg">
                    <p className="text-sm text-muted-foreground">You have unsaved changes</p>
                    <Button onClick={save} disabled={updateBrand.isPending} className="gap-2">
                        {updateBrand.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        Save changes
                    </Button>
                </div>
            )}
        </div>
    );
}
