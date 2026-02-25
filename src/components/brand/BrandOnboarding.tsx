import { useState, useEffect } from "react";
import { ArrowRight, ArrowLeft, Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUpdateBrand, type Brand } from "@/hooks/use-brand-data";
import { useQueryClient } from "@tanstack/react-query";

// ─── Constants ─────────────────────────────────────────────────────────────────
const TOTAL_STEPS = 6;

const VIBES = [
    { id: "Premium minimal", emoji: "✦", label: "Premium minimal", desc: "Clean, quiet luxury", color: "#18181b", accent: "#e4e4e7" },
    { id: "Warm friendly", emoji: "☀", label: "Warm friendly", desc: "Cozy, approachable", color: "#92400e", accent: "#fef3c7" },
    { id: "Bold edgy", emoji: "⚡", label: "Bold edgy", desc: "Loud, daring, striking", color: "#4c1d95", accent: "#ede9fe" },
    { id: "Playful", emoji: "✿", label: "Playful", desc: "Fun, expressive, joyful", color: "#9d174d", accent: "#fce7f3" },
    { id: "Clean clinical", emoji: "◈", label: "Clean clinical", desc: "Medical, precise, trusted", color: "#075985", accent: "#e0f2fe" },
    { id: "Traditional heritage", emoji: "❧", label: "Traditional heritage", desc: "Roots, craft, authentic", color: "#44403c", accent: "#fef9c3" },
];

const AUDIENCE_CHIPS = [
    "Women 18 to 24", "Women 25 to 34", "Women 35 plus",
    "Men 18 to 24", "Men 25 to 34",
    "Teens", "Kids", "New moms", "Working professionals",
    "Gift buyers", "Unisex", "Seniors",
];

const MARKET_CHIPS = [
    "Pan India", "Delhi NCR", "Mumbai", "Bangalore",
    "Hyderabad", "Chennai", "Kolkata", "UAE", "UK", "USA",
];

const LANGUAGES = [
    { id: "English", label: "English (India)", sub: "Standard Indian English" },
    { id: "Hinglish", label: "Hinglish", sub: "Hindi + English mix" },
    { id: "Hindi", label: "Hindi", sub: "हिन्दी" },
    { id: "Global English", label: "Global English", sub: "Clear and universal" },
];

const CTA_OPTIONS = [
    { id: "DM to order", emoji: "💬", label: "DM to order" },
    { id: "Link in bio", emoji: "🔗", label: "Link in bio" },
    { id: "Shop now", emoji: "🛍", label: "Shop now" },
    { id: "Comment", emoji: "💭", label: "Comment" },
    { id: "Save this", emoji: "🔖", label: "Save this" },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────
function parseJsonArray(raw: string | null): string[] {
    if (!raw) return [];
    try { return JSON.parse(raw); } catch { return []; }
}

function toJsonArray(arr: string[]): string {
    return JSON.stringify(arr);
}

// ─── Types ─────────────────────────────────────────────────────────────────────
interface FormState {
    brandVibe: string;
    targetAudienceTags: string[];
    targetAudienceNote: string;
    primaryMarket: string;
    primaryMarketCity: string;
    captionLanguage: string;
    ctaPreference: string;
    keywordsToWeave: string[];
    doNotSayList: string[];
    websiteUrl: string;
}

interface BrandOnboardingProps {
    brand: Brand;
    onComplete: () => void;
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function BrandOnboarding({ brand, onComplete }: BrandOnboardingProps) {
    const storageKey = `onboarding-progress-${brand.id}`;

    // Load saved progress from localStorage
    const loadSavedState = (): { step: number; form: FormState } => {
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) return JSON.parse(saved);
        } catch { }
        return {
            step: 0,
            form: {
                brandVibe: brand.brandVibe || "",
                targetAudienceTags: parseJsonArray(brand.targetAudienceTags),
                targetAudienceNote: brand.targetAudienceNote || brand.targetAudience || "",
                primaryMarket: brand.primaryMarket || brand.brandLocation || "",
                primaryMarketCity: brand.primaryMarketCity || "",
                captionLanguage: brand.captionLanguage || brand.languageStyle || "",
                ctaPreference: brand.ctaPreference || "",
                keywordsToWeave: parseJsonArray(brand.keywordsToWeave),
                doNotSayList: parseJsonArray(brand.doNotSayList),
                websiteUrl: brand.websiteUrl || "",
            },
        };
    };

    const saved = loadSavedState();
    const [step, setStep] = useState(saved.step);
    const [form, setForm] = useState<FormState>(saved.form);
    const [animDir, setAnimDir] = useState<"forward" | "back">("forward");
    const [animating, setAnimating] = useState(false);
    const updateBrand = useUpdateBrand(brand.id);
    const qc = useQueryClient();

    // Persist to localStorage on every change
    useEffect(() => {
        try { localStorage.setItem(storageKey, JSON.stringify({ step, form })); } catch { }
    }, [step, form]);

    function updateForm<K extends keyof FormState>(key: K, val: FormState[K]) {
        setForm((f) => ({ ...f, [key]: val }));
    }

    function navigate(direction: "forward" | "back") {
        setAnimDir(direction);
        setAnimating(true);
        setTimeout(() => {
            setStep((s) => direction === "forward" ? s + 1 : s - 1);
            setAnimating(false);
        }, 160);
    }

    function next() { if (step < TOTAL_STEPS - 1) navigate("forward"); }
    function back() { if (step > 0) navigate("back"); }

    async function finish() {
        const now = new Date().toISOString();
        await updateBrand.mutateAsync({
            // v2 fields
            brandVibe: form.brandVibe || undefined,
            targetAudienceTags: toJsonArray(form.targetAudienceTags),
            targetAudienceNote: form.targetAudienceNote || undefined,
            primaryMarket: form.primaryMarket || undefined,
            primaryMarketCity: form.primaryMarketCity || undefined,
            captionLanguage: form.captionLanguage || undefined,
            ctaPreference: form.ctaPreference || undefined,
            keywordsToWeave: toJsonArray(form.keywordsToWeave),
            doNotSayList: toJsonArray(form.doNotSayList),
            websiteUrl: form.websiteUrl || undefined,
            onboardingCompletedAt: now,
            onboardingComplete: true,
        });
        localStorage.removeItem(storageKey);
        qc.invalidateQueries({ queryKey: ["brands"] });
        onComplete();
    }

    const canContinue = [
        !!form.brandVibe,                              // step 0: vibe
        form.targetAudienceTags.length > 0 || !!form.targetAudienceNote.trim(), // step 1: audience
        !!form.primaryMarket.trim(),                   // step 2: market
        !!form.captionLanguage,                        // step 3: language
        !!form.ctaPreference,                          // step 4: CTA
        true,                                          // step 5: optional last touches
    ][step] ?? true;

    const isFinalStep = step === TOTAL_STEPS - 1;
    const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 overflow-y-auto">
            <div
                className={cn(
                    "relative w-full max-w-[680px] rounded-2xl bg-white shadow-2xl overflow-hidden transition-all duration-160",
                    animating
                        ? animDir === "forward"
                            ? "opacity-0 translate-x-4"
                            : "opacity-0 -translate-x-4"
                        : "opacity-100 translate-x-0"
                )}
                style={{ color: "#111" }}
            >
                {/* ── Top progress bar ── */}
                <div className="px-8 pt-7 pb-5">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: "#6366f1" }}>
                            Step {step + 1} of {TOTAL_STEPS}
                        </span>
                        <span className="text-xs" style={{ color: "#9ca3af" }}>
                            {Math.round(progressPct)}% complete
                        </span>
                    </div>
                    <div className="h-1 rounded-full" style={{ background: "#f3f4f6" }}>
                        <div
                            className="h-full rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${progressPct}%`, background: "#6366f1" }}
                        />
                    </div>
                </div>

                {/* ── Step content ── */}
                <div className="px-8 pb-8 min-h-[420px] flex flex-col">
                    {step === 0 && (
                        <StepVibe selected={form.brandVibe} onSelect={(v) => { updateForm("brandVibe", v); setTimeout(next, 260); }} />
                    )}
                    {step === 1 && (
                        <StepAudience
                            tags={form.targetAudienceTags}
                            note={form.targetAudienceNote}
                            onTagsChange={(v) => updateForm("targetAudienceTags", v)}
                            onNoteChange={(v) => updateForm("targetAudienceNote", v)}
                        />
                    )}
                    {step === 2 && (
                        <StepMarket
                            market={form.primaryMarket}
                            city={form.primaryMarketCity}
                            onMarketChange={(v) => updateForm("primaryMarket", v)}
                            onCityChange={(v) => updateForm("primaryMarketCity", v)}
                        />
                    )}
                    {step === 3 && (
                        <StepLanguage selected={form.captionLanguage} onSelect={(v) => { updateForm("captionLanguage", v); setTimeout(next, 260); }} />
                    )}
                    {step === 4 && (
                        <StepCTA selected={form.ctaPreference} onSelect={(v) => { updateForm("ctaPreference", v); setTimeout(next, 260); }} />
                    )}
                    {step === 5 && (
                        <StepLastTouches
                            keywords={form.keywordsToWeave}
                            doNotSay={form.doNotSayList}
                            websiteUrl={form.websiteUrl}
                            onKeywordsChange={(v) => updateForm("keywordsToWeave", v)}
                            onDoNotSayChange={(v) => updateForm("doNotSayList", v)}
                            onWebsiteChange={(v) => updateForm("websiteUrl", v)}
                        />
                    )}

                    {/* ── Navigation ── */}
                    <div className="mt-auto pt-7 flex items-center justify-between">
                        <div>
                            {step > 0 && (
                                <button
                                    onClick={back}
                                    className="flex items-center gap-1.5 text-sm font-medium transition-colors"
                                    style={{ color: "#6b7280" }}
                                    onMouseEnter={(e) => (e.currentTarget.style.color = "#111")}
                                    onMouseLeave={(e) => (e.currentTarget.style.color = "#6b7280")}
                                >
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                    Back
                                </button>
                            )}
                        </div>

                        <button
                            onClick={isFinalStep ? finish : next}
                            disabled={!canContinue || updateBrand.isPending}
                            className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-all"
                            style={{
                                background: canContinue ? "#6366f1" : "#e5e7eb",
                                color: canContinue ? "#fff" : "#9ca3af",
                                cursor: canContinue ? "pointer" : "not-allowed",
                            }}
                        >
                            {updateBrand.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : isFinalStep ? (
                                <>Finish setup</>
                            ) : (
                                <>
                                    Continue
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Step 1: Brand Vibe ────────────────────────────────────────────────────────
function StepVibe({ selected, onSelect }: { selected: string; onSelect: (v: string) => void }) {
    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="What is your brand vibe?"
                helper="This shapes the writing style and emotional tone."
            />
            <div className="grid grid-cols-2 gap-3">
                {VIBES.map((v) => {
                    const isSelected = selected === v.id;
                    return (
                        <button
                            key={v.id}
                            onClick={() => onSelect(v.id)}
                            className="relative rounded-xl p-4 text-left border-2 transition-all duration-150"
                            style={{
                                borderColor: isSelected ? "#6366f1" : "#e5e7eb",
                                background: isSelected ? "#eef2ff" : "#fafafa",
                                boxShadow: isSelected ? "0 0 0 1px #6366f1" : undefined,
                            }}
                        >
                            <div
                                className="w-9 h-9 rounded-lg flex items-center justify-center text-base mb-2.5"
                                style={{ background: v.color, color: v.accent }}
                            >
                                {v.emoji}
                            </div>
                            <p className="text-sm font-semibold" style={{ color: "#111" }}>{v.label}</p>
                            <p className="text-xs mt-0.5" style={{ color: "#6b7280" }}>{v.desc}</p>
                            {isSelected && (
                                <div
                                    className="absolute top-2.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full"
                                    style={{ background: "#6366f1" }}
                                >
                                    <Check className="h-2.5 w-2.5 text-white" />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Step 2: Audience ──────────────────────────────────────────────────────────
function StepAudience({
    tags, note,
    onTagsChange, onNoteChange,
}: {
    tags: string[];
    note: string;
    onTagsChange: (v: string[]) => void;
    onNoteChange: (v: string) => void;
}) {
    function toggleChip(chip: string) {
        if (tags.includes(chip)) {
            onTagsChange(tags.filter((t) => t !== chip));
        } else {
            onTagsChange([...tags, chip]);
        }
    }

    function removeTag(tag: string) {
        onTagsChange(tags.filter((t) => t !== tag));
    }

    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="Who do you sell to?"
                helper="Pick 1 to 3. Or type your own below."
            />

            {/* Chip suggestions */}
            <div className="flex flex-wrap gap-2">
                {AUDIENCE_CHIPS.map((chip) => {
                    const active = tags.includes(chip);
                    return (
                        <button
                            key={chip}
                            onClick={() => toggleChip(chip)}
                            className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-150"
                            style={{
                                borderColor: active ? "#6366f1" : "#e5e7eb",
                                background: active ? "#eef2ff" : "#fff",
                                color: active ? "#4f46e5" : "#374151",
                            }}
                        >
                            {chip}
                        </button>
                    );
                })}
            </div>

            {/* Selected pills + free text input */}
            <div>
                <p className="text-xs font-medium mb-2" style={{ color: "#6b7280" }}>
                    Custom description (optional)
                </p>
                <div
                    className="flex flex-wrap gap-2 min-h-[48px] rounded-xl border px-3 py-2.5 focus-within:ring-2 transition-all"
                    style={{ borderColor: "#e5e7eb", background: "#fafafa", "--tw-ring-color": "#6366f1" } as any}
                >
                    {tags.map((tag) => (
                        <span
                            key={tag}
                            className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                            style={{ background: "#eef2ff", color: "#4f46e5", border: "1px solid #c7d2fe" }}
                        >
                            {tag}
                            <button
                                onClick={() => removeTag(tag)}
                                className="ml-0.5 leading-none hover:opacity-70 transition-opacity"
                                style={{ color: "#6366f1" }}
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    ))}
                    <input
                        type="text"
                        value={note}
                        onChange={(e) => onNoteChange(e.target.value)}
                        placeholder={tags.length === 0 ? 'e.g. Urban working women in Delhi, 25 to 35' : 'Add more detail...'}
                        className="flex-1 min-w-[180px] bg-transparent text-sm focus:outline-none"
                        style={{ color: "#111" }}
                    />
                </div>
                <p className="text-xs mt-1.5" style={{ color: "#9ca3af" }}>
                    Chips above + any typed text will both be used.
                </p>
            </div>
        </div>
    );
}

// ─── Step 3: Market ────────────────────────────────────────────────────────────
function StepMarket({
    market, city,
    onMarketChange, onCityChange,
}: {
    market: string;
    city: string;
    onMarketChange: (v: string) => void;
    onCityChange: (v: string) => void;
}) {
    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="Where do you primarily sell?"
                helper="Helps localize your captions and stops random Western city references."
            />
            <div className="flex flex-wrap gap-2">
                {MARKET_CHIPS.map((chip) => {
                    const active = market === chip;
                    return (
                        <button
                            key={chip}
                            onClick={() => onMarketChange(active ? "" : chip)}
                            className="rounded-full border px-4 py-2 text-sm font-medium transition-all duration-150"
                            style={{
                                borderColor: active ? "#6366f1" : "#e5e7eb",
                                background: active ? "#eef2ff" : "#fff",
                                color: active ? "#4f46e5" : "#374151",
                                boxShadow: active ? "0 0 0 1px #6366f1" : undefined,
                            }}
                        >
                            {chip}
                        </button>
                    );
                })}
            </div>
            <div>
                <p className="text-xs font-medium mb-2" style={{ color: "#6b7280" }}>
                    Or type your own city / country
                </p>
                <input
                    type="text"
                    value={city || (MARKET_CHIPS.includes(market) ? "" : market)}
                    onChange={(e) => {
                        onCityChange(e.target.value);
                        if (e.target.value) onMarketChange(e.target.value);
                    }}
                    placeholder="e.g. Pune, South India, Singapore"
                    className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                    style={{ borderColor: "#e5e7eb", background: "#fafafa", color: "#111", "--tw-ring-color": "#6366f1" } as any}
                />
            </div>
        </div>
    );
}

// ─── Step 4: Caption Language ──────────────────────────────────────────────────
function StepLanguage({ selected, onSelect }: { selected: string; onSelect: (v: string) => void }) {
    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="Caption language style?"
                helper="Controls how your captions sound culturally."
            />
            <div className="grid grid-cols-2 gap-3">
                {LANGUAGES.map((l) => {
                    const isSelected = selected === l.id;
                    return (
                        <button
                            key={l.id}
                            onClick={() => onSelect(l.id)}
                            className="relative rounded-xl border-2 p-5 text-left transition-all duration-150"
                            style={{
                                borderColor: isSelected ? "#6366f1" : "#e5e7eb",
                                background: isSelected ? "#eef2ff" : "#fafafa",
                                boxShadow: isSelected ? "0 0 0 1px #6366f1" : undefined,
                            }}
                        >
                            <p className="font-semibold text-sm" style={{ color: "#111" }}>{l.label}</p>
                            <p className="text-xs mt-1" style={{ color: "#6b7280" }}>{l.sub}</p>
                            {isSelected && (
                                <div
                                    className="absolute top-2.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full"
                                    style={{ background: "#6366f1" }}
                                >
                                    <Check className="h-2.5 w-2.5 text-white" />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Step 5: CTA ───────────────────────────────────────────────────────────────
function StepCTA({ selected, onSelect }: { selected: string; onSelect: (v: string) => void }) {
    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="Preferred call to action?"
                helper="We will use this at the end of every caption."
            />
            <div className="flex flex-col gap-2.5">
                {CTA_OPTIONS.map((c) => {
                    const isSelected = selected === c.id;
                    return (
                        <button
                            key={c.id}
                            onClick={() => onSelect(c.id)}
                            className="flex items-center gap-3.5 rounded-xl border-2 px-5 py-3.5 text-left transition-all duration-150"
                            style={{
                                borderColor: isSelected ? "#6366f1" : "#e5e7eb",
                                background: isSelected ? "#eef2ff" : "#fafafa",
                                boxShadow: isSelected ? "0 0 0 1px #6366f1" : undefined,
                            }}
                        >
                            <span className="text-xl">{c.emoji}</span>
                            <span className="text-sm font-medium" style={{ color: "#111" }}>{c.label}</span>
                            {isSelected && (
                                <div
                                    className="ml-auto flex h-5 w-5 items-center justify-center rounded-full"
                                    style={{ background: "#6366f1" }}
                                >
                                    <Check className="h-3 w-3 text-white" />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Step 6: Last Touches ──────────────────────────────────────────────────────
function StepLastTouches({
    keywords, doNotSay, websiteUrl,
    onKeywordsChange, onDoNotSayChange, onWebsiteChange,
}: {
    keywords: string[];
    doNotSay: string[];
    websiteUrl: string;
    onKeywordsChange: (v: string[]) => void;
    onDoNotSayChange: (v: string[]) => void;
    onWebsiteChange: (v: string) => void;
}) {
    return (
        <div className="flex flex-col gap-5">
            <StepHeader
                title="Last touches"
                helper="Optional. You can edit these later in Settings."
                optionalBadge
            />
            <div className="flex flex-col gap-4">
                <TagInputField
                    label="Keywords to weave in"
                    placeholder="e.g. organic, ayurvedic, chemical free"
                    hint="Comma separated. Naturally seeded into captions."
                    value={keywords}
                    onChange={onKeywordsChange}
                />
                <TagInputField
                    label="Words to avoid"
                    placeholder="e.g. luxury, sophisticated, Paris"
                    hint="The AI will never use these."
                    value={doNotSay}
                    onChange={onDoNotSayChange}
                />
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold" style={{ color: "#111" }}>
                        Website URL <span className="font-normal text-xs" style={{ color: "#9ca3af" }}>(optional)</span>
                    </label>
                    <input
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => onWebsiteChange(e.target.value)}
                        placeholder="https://yourbrand.com"
                        className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                        style={{ borderColor: "#e5e7eb", background: "#fafafa", color: "#111", "--tw-ring-color": "#6366f1" } as any}
                    />
                    <p className="text-xs" style={{ color: "#9ca3af" }}>
                        Optional. Add or update later in Settings.
                    </p>
                </div>
            </div>
        </div>
    );
}

// ─── Shared sub-components ─────────────────────────────────────────────────────
function StepHeader({ title, helper, optionalBadge }: { title: string; helper: string; optionalBadge?: boolean }) {
    return (
        <div>
            {optionalBadge && (
                <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium mb-2"
                    style={{ background: "#f3f4f6", color: "#6b7280" }}
                >
                    Optional
                </span>
            )}
            <h2 className="text-xl font-bold tracking-tight" style={{ color: "#111" }}>{title}</h2>
            <p className="mt-1 text-sm" style={{ color: "#6b7280" }}>{helper}</p>
        </div>
    );
}

function TagInputField({
    label, placeholder, hint, value, onChange,
}: {
    label: string;
    placeholder: string;
    hint: string;
    value: string[];
    onChange: (v: string[]) => void;
}) {
    const [input, setInput] = useState("");

    function addFromInput() {
        const parts = input.split(",").map((p) => p.trim()).filter(Boolean);
        if (parts.length > 0) {
            onChange([...new Set([...value, ...parts])]);
            setInput("");
        }
    }

    function removeTag(tag: string) {
        onChange(value.filter((t) => t !== tag));
    }

    return (
        <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold" style={{ color: "#111" }}>{label}</label>
            <div
                className="flex flex-wrap gap-1.5 min-h-[44px] rounded-xl border px-3 py-2.5 focus-within:ring-2 transition-all"
                style={{ borderColor: "#e5e7eb", background: "#fafafa" }}
            >
                {value.map((tag) => (
                    <span
                        key={tag}
                        className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                        style={{ background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb" }}
                    >
                        {tag}
                        <button onClick={() => removeTag(tag)} className="ml-0.5 leading-none hover:opacity-60">
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addFromInput(); } }}
                    onBlur={addFromInput}
                    placeholder={value.length === 0 ? placeholder : "Add more..."}
                    className="flex-1 min-w-[140px] bg-transparent text-sm focus:outline-none"
                    style={{ color: "#111" }}
                />
            </div>
            <p className="text-xs" style={{ color: "#9ca3af" }}>{hint}</p>
        </div>
    );
}
