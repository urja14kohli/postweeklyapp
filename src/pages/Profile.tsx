import { useState, useEffect } from "react";
import { Globe, Loader2, Check, Instagram, CheckCircle, ChevronRight, Pencil, LogOut } from "lucide-react";
import { signOut, useAuthState } from "@/lib/auth-client";
import { useActiveBrand, useUpdateBrand, useIngestWebsite, useDashboardStats } from "@/hooks/use-brand-data";
import { useSocialStatus, useConnectInstagram, useDisconnectSocial } from "@/hooks/useInstagramConnection";
import { cn } from "@/lib/utils";

const VIBES = [
  { id: "Premium minimal", label: "Minimal" },
  { id: "Warm friendly", label: "Warm" },
  { id: "Bold edgy", label: "Bold" },
  { id: "Playful", label: "Playful" },
  { id: "Clean clinical", label: "Clinical" },
  { id: "Traditional heritage", label: "Heritage" },
];

const LANGUAGES = [
  { id: "English", label: "English" },
  { id: "Hinglish", label: "Hinglish" },
  { id: "Hindi", label: "Hindi" },
  { id: "Global English", label: "Global" },
];

const CTA_OPTIONS = [
  "Shop now", "Link in bio", "DM to order",
  "Comment below", "Save this",
];

export default function Profile() {
  const { user } = useAuthState();
  const { brand, isLoading } = useActiveBrand();
  const [signingOut, setSigningOut] = useState(false);
  const updateBrand = useUpdateBrand(brand?.id);
  const ingestWebsite = useIngestWebsite(brand?.id);
  const stats = useDashboardStats(brand?.id);
  const { data: socialStatus } = useSocialStatus(brand?.id);
  const connectIg = useConnectInstagram(brand?.id);
  const disconnectSocial = useDisconnectSocial(brand?.id);

  const [editSection, setEditSection] = useState<string | null>(null);
  const [form, setForm] = useState({
    brandVibe: "", targetAudience: "", brandLocation: "", languageStyle: "English",
    ctaPreference: "", captionLengthMode: "Medium", avoidWords: "", brandKeywords: "", websiteUrl: "",
  });

  useEffect(() => {
    if (brand) {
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
  }

  async function saveSection() {
    await updateBrand.mutateAsync(form);
    setEditSection(null);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      window.location.href = "/login";
    } catch {
      setSigningOut(false);
    }
  }

  if (isLoading || !brand) return null;

  const igConnected = socialStatus?.instagram.connected;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Profile header — IG style */}
      <div className="flex items-start gap-6 pb-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-2xl font-bold text-primary">
          {brand.name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 pt-1">
          <h1 className="text-xl font-bold">{brand.name}</h1>
          {brand.brandVibe && (
            <p className="text-[13px] text-muted-foreground mt-0.5">{brand.brandVibe}</p>
          )}
          {brand.brandContextSummary && (
            <p className="text-[12px] text-muted-foreground mt-1 leading-relaxed line-clamp-2">
              {brand.brandContextSummary}
            </p>
          )}
          {brand.websiteUrl && (
            <a
              href={brand.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <Globe className="h-3 w-3" />
              {brand.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          )}
        </div>
      </div>

      {/* Stats row — like IG */}
      <div className="grid grid-cols-3 border-y border-border/60 py-4 mb-6">
        <div className="text-center">
          <p className="text-lg font-bold">{stats.totalPosts}</p>
          <p className="text-[11px] text-muted-foreground">Posts</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold">{stats.productsCount}</p>
          <p className="text-[11px] text-muted-foreground">Products</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold">{stats.weekStreak}</p>
          <p className="text-[11px] text-muted-foreground">Weeks active</p>
        </div>
      </div>

      {/* Instagram connect */}
      {!igConnected && (
        <button
          onClick={() => connectIg.mutate()}
          className="w-full flex items-center justify-between rounded-2xl border-2 border-pink-100 bg-gradient-to-r from-purple-50/50 to-pink-50/50 p-4 mb-6 text-left transition-all hover:border-pink-200"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
              <Instagram className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-foreground">Connect Instagram</p>
              <p className="text-[11px] text-muted-foreground">Auto-publish your approved posts</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      )}

      {/* Sections */}
      <div className="space-y-3">
        {/* Connected accounts */}
        <SectionCard title="Connected accounts">
          <div className="divide-y divide-border/40">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/10 to-pink-500/10">
                  <Instagram className="h-3.5 w-3.5 text-pink-500" />
                </div>
                <div>
                  <p className="text-[13px] font-medium">Instagram</p>
                  <p className="text-[11px] text-muted-foreground">
                    {igConnected ? `@${socialStatus?.instagram.username}` : "Not connected"}
                  </p>
                </div>
              </div>
              {igConnected ? (
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-[11px] text-green-600">
                    <CheckCircle className="h-3 w-3" /> Connected
                  </span>
                  <button
                    onClick={() => disconnectSocial.mutate()}
                    className="text-[11px] text-muted-foreground hover:text-destructive"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => connectIg.mutate()}
                  className="rounded-lg bg-foreground px-3 py-1.5 text-[11px] font-medium text-background"
                >
                  Connect
                </button>
              )}
            </div>
          </div>
        </SectionCard>

        {/* Brand voice */}
        <SectionCard
          title="Brand voice"
          editing={editSection === "voice"}
          onEdit={() => setEditSection(editSection === "voice" ? null : "voice")}
          onSave={saveSection}
          saving={updateBrand.isPending}
        >
          {editSection === "voice" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[12px] font-medium text-muted-foreground">Vibe</p>
                <div className="flex flex-wrap gap-1.5">
                  {VIBES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => set("brandVibe", v.id)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all",
                        form.brandVibe === v.id
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-[12px] font-medium text-muted-foreground">Language</p>
                <div className="flex gap-1.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => set("languageStyle", l.id)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all",
                        form.languageStyle === l.id
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-[12px] font-medium text-muted-foreground">Call to action</p>
                <div className="flex flex-wrap gap-1.5">
                  {CTA_OPTIONS.map((c) => (
                    <button
                      key={c}
                      onClick={() => set("ctaPreference", c)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all",
                        form.ctaPreference === c
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {form.brandVibe && <Pill>{form.brandVibe}</Pill>}
              {form.languageStyle && <Pill>{form.languageStyle}</Pill>}
              {form.ctaPreference && <Pill>{form.ctaPreference}</Pill>}
              {form.captionLengthMode && <Pill>{form.captionLengthMode} captions</Pill>}
              {!form.brandVibe && !form.languageStyle && (
                <p className="text-[12px] text-muted-foreground">Not set yet</p>
              )}
            </div>
          )}
        </SectionCard>

        {/* Audience & market */}
        <SectionCard
          title="Audience & market"
          editing={editSection === "audience"}
          onEdit={() => setEditSection(editSection === "audience" ? null : "audience")}
          onSave={saveSection}
          saving={updateBrand.isPending}
        >
          {editSection === "audience" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <p className="text-[12px] font-medium text-muted-foreground">Target audience</p>
                <input
                  value={form.targetAudience}
                  onChange={(e) => set("targetAudience", e.target.value)}
                  placeholder="e.g. Urban working women, 25-35"
                  className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-foreground/10"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[12px] font-medium text-muted-foreground">Primary market</p>
                <input
                  value={form.brandLocation}
                  onChange={(e) => set("brandLocation", e.target.value)}
                  placeholder="e.g. Delhi NCR, Pan India"
                  className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-foreground/10"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {form.targetAudience && <Pill>{form.targetAudience}</Pill>}
              {form.brandLocation && <Pill>{form.brandLocation}</Pill>}
              {!form.targetAudience && !form.brandLocation && (
                <p className="text-[12px] text-muted-foreground">Not set yet</p>
              )}
            </div>
          )}
        </SectionCard>

        {/* Keywords & controls */}
        <SectionCard
          title="Content controls"
          editing={editSection === "controls"}
          onEdit={() => setEditSection(editSection === "controls" ? null : "controls")}
          onSave={saveSection}
          saving={updateBrand.isPending}
        >
          {editSection === "controls" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <p className="text-[12px] font-medium text-muted-foreground">Keywords to include</p>
                <input
                  value={form.brandKeywords}
                  onChange={(e) => set("brandKeywords", e.target.value)}
                  placeholder="organic, ayurvedic, chemical-free"
                  className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-foreground/10"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[12px] font-medium text-muted-foreground">Words to avoid</p>
                <input
                  value={form.avoidWords}
                  onChange={(e) => set("avoidWords", e.target.value)}
                  placeholder="luxury, sophisticated, Paris"
                  className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-foreground/10"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {form.brandKeywords?.split(",").filter(Boolean).map((k, i) => (
                <Pill key={i}>{k.trim()}</Pill>
              ))}
              {form.avoidWords?.split(",").filter(Boolean).map((k, i) => (
                <Pill key={`a-${i}`} variant="muted">Avoid: {k.trim()}</Pill>
              ))}
              {!form.brandKeywords && !form.avoidWords && (
                <p className="text-[12px] text-muted-foreground">No keywords or restrictions set</p>
              )}
            </div>
          )}
        </SectionCard>

        {/* Website */}
        <SectionCard title="Website">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="url"
                value={form.websiteUrl}
                onChange={(e) => set("websiteUrl", e.target.value)}
                placeholder="https://yourbrand.com"
                className="w-full rounded-xl border border-border bg-white pl-8 pr-3 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-foreground/10"
              />
            </div>
            <button
              onClick={async () => {
                if (!form.websiteUrl) return;
                if (form.websiteUrl !== brand.websiteUrl) {
                  await updateBrand.mutateAsync({ websiteUrl: form.websiteUrl });
                }
                await ingestWebsite.mutateAsync(form.websiteUrl);
              }}
              disabled={!form.websiteUrl || ingestWebsite.isPending}
              className="shrink-0 rounded-xl border border-border px-4 py-2.5 text-[12px] font-medium transition-colors hover:bg-secondary/50 disabled:opacity-40"
            >
              {ingestWebsite.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Analyze"}
            </button>
          </div>
          {brand.brandContextSummary && (
            <div className="mt-3 rounded-xl bg-green-50/50 border border-green-100 px-4 py-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Check className="h-3 w-3 text-green-600" />
                <p className="text-[11px] font-medium text-green-700">Context extracted</p>
              </div>
              <p className="text-[12px] text-muted-foreground leading-relaxed">{brand.brandContextSummary}</p>
            </div>
          )}
        </SectionCard>

        <div className="rounded-2xl border border-border/60 bg-card p-5">
          <p className="text-[13px] font-semibold mb-1">Account</p>
          {user?.email && (
            <p className="text-[12px] text-muted-foreground mb-4">{user.email}</p>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex items-center gap-2 rounded-xl border border-border/60 px-4 py-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary/40 hover:text-foreground disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  children,
  editing,
  onEdit,
  onSave,
  saving,
}: {
  title: string;
  children: React.ReactNode;
  editing?: boolean;
  onEdit?: () => void;
  onSave?: () => void;
  saving?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-semibold">{title}</p>
        {onEdit && (
          <button
            onClick={editing ? onSave : onEdit}
            disabled={saving}
            className="text-[12px] font-medium text-primary transition-colors hover:text-primary/80"
          >
            {saving ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : editing ? (
              "Save"
            ) : (
              <Pencil className="h-3 w-3" />
            )}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Pill({ children, variant = "default" }: { children: React.ReactNode; variant?: "default" | "muted" }) {
  return (
    <span className={cn(
      "rounded-full px-2.5 py-1 text-[11px] font-medium",
      variant === "muted"
        ? "bg-red-50 text-red-600 border border-red-100"
        : "bg-secondary text-foreground"
    )}>
      {children}
    </span>
  );
}
