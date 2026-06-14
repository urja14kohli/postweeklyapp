import { useState, useEffect, useRef } from "react";
import {
  Globe, Loader2, Check, Instagram, CheckCircle, Pencil,
  LogOut, Link2, MessageSquare, Palette, Languages,
  AlignLeft, Users, Plus, Upload, RefreshCw, Mail,
} from "lucide-react";
import { signOut, useAuthState, sendEmailChangeOtp, verifyEmailChange } from "@/lib/auth-client";
import { toast } from "sonner";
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

const LANGUAGES_LIST = [
  { id: "English", label: "English" },
  { id: "Hinglish", label: "Hinglish" },
  { id: "Hindi", label: "Hindi" },
  { id: "Global English", label: "Global" },
];

const CAPTION_LENGTHS = ["Short", "Medium", "Long"];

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
  const { data: socialStatus } = useSocialStatus(brand?.id);
  const connectIg = useConnectInstagram(brand?.id);
  const disconnectSocial = useDisconnectSocial(brand?.id);

  const [editSection, setEditSection] = useState<string | null>(null);
  const [form, setForm] = useState({
    brandVibe: "", targetAudience: "", brandLocation: "", languageStyle: "English",
    ctaPreference: "", captionLengthMode: "Medium", avoidWords: "", brandKeywords: "",
    websiteUrl: "", name: "", description: "",
  });

  // Email change state
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState(["" ,"", "", "", "", ""]);
  const [emailStep, setEmailStep] = useState<"idle" | "otp" | "done">("idle");
  const [emailLoading, setEmailLoading] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (editSection === "header" && user?.email && !newEmail) {
      setNewEmail(user.email);
    }
  }, [editSection, user?.email, newEmail]);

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
        name: brand.name || "",
        description: brand.description || "",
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

  async function handleSendEmailOtp() {
    if (!newEmail || newEmail === user?.email) return;
    setEmailLoading(true);
    try {
      await sendEmailChangeOtp(newEmail);
      setEmailStep("otp");
      toast.success("Verification code sent to " + newEmail);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      toast.error(err.message || "Failed to send code");
    } finally {
      setEmailLoading(false);
    }
  }

  async function handleVerifyEmailOtp() {
    const code = emailOtp.join("");
    if (code.length !== 6) return;
    setEmailLoading(true);
    try {
      await verifyEmailChange(newEmail, code);
      setEmailStep("done");
      toast.success("Email updated successfully!");
      // Refresh auth state
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      toast.error(err.message || "Invalid code");
      setEmailOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } finally {
      setEmailLoading(false);
    }
  }

  function handleOtpChange(index: number, value: string) {
    if (value.length > 1) value = value.slice(-1);
    const next = [...emailOtp];
    next[index] = value;
    setEmailOtp(next);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !emailOtp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").slice(0, 6);
    const next = [...emailOtp];
    pasted.split("").forEach((c, i) => { if (i < 6) next[i] = c; });
    setEmailOtp(next);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  if (isLoading || !brand) return null;

  const igConnected = socialStatus?.instagram.connected;
  const igUsername = socialStatus?.instagram.username;
  const igProfilePic = socialStatus?.instagram.profilePictureUrl;
  const websiteDisplay = brand.websiteUrl?.replace(/^https?:\/\//, "").replace(/\/$/, "") || "";
  const now = new Date();
  const offsetMin = -now.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const absMin = Math.abs(offsetMin);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tzString = `(GMT${sign}${String(Math.floor(absMin / 60)).padStart(2, "0")}:${String(absMin % 60).padStart(2, "0")}) ${timezone.replace(/_/g, " ").split("/").pop()}`;

  const contentStyle = [
    brand.ctaPreference ? "Product-focused" : null,
    brand.brandKeywords ? "Educational" : null,
  ].filter(Boolean).join(", ") || "General";

  // Collect brand asset images: IG profile pic, logo, etc.
  const brandAssets: { src: string; label: string }[] = [];
  if (igProfilePic) brandAssets.push({ src: igProfilePic, label: "Instagram" });
  if (brand.logoUrl && brand.logoUrl !== igProfilePic) brandAssets.push({ src: brand.logoUrl, label: "Logo" });

  return (
    <div className="mx-auto pb-4 px-10 sm:px-16">
      {/* ─── Top Header Row ──────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-1">
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-bold tracking-tight text-foreground leading-tight">
            {brand.name}
          </h1>
          {(brand.description || brand.brandVibe) && (
            <p className="text-[14px] text-muted-foreground mt-0.5">
              {brand.description || brand.brandVibe}
            </p>
          )}
          <div className="flex items-center gap-4 mt-2">
            {igConnected && igUsername && (
              <a href={`https://instagram.com/${igUsername}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors">
                <Instagram className="h-3.5 w-3.5" />
                @{igUsername}
              </a>
            )}
            {websiteDisplay && (
              <a href={brand.websiteUrl?.startsWith("http") ? brand.websiteUrl : `https://${brand.websiteUrl}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors">
                <Globe className="h-3.5 w-3.5" />
                {websiteDisplay}
              </a>
            )}
          </div>
        </div>
        {/* Actions: Sign out + Edit profile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex items-center gap-1.5 rounded-xl border border-border/60 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
          <button
            onClick={() => setEditSection(editSection === "header" ? null : "header")}
            className="flex items-center gap-2 rounded-xl bg-foreground text-background px-4 py-2 text-[13px] font-medium transition-all hover:opacity-90 active:scale-[0.97]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit profile
          </button>
        </div>
      </div>

      {/* Edit header inline */}
      {editSection === "header" && (
        <div className="mt-3 mb-1 rounded-2xl border border-border/60 bg-card p-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Brand name</label>
              <input value={form.name} onChange={(e) => set("name", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-foreground/10 transition-shadow" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Tagline</label>
              <input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="e.g. Premium minimal fragrances"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-foreground/10 transition-shadow" />
            </div>
          </div>

          {/* Email change section */}
          <div className="mt-3 pt-3 border-t border-border/40">
            <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <Mail className="h-3 w-3" /> Email address
            </label>
            {emailStep === "done" ? (
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex items-center gap-1.5 text-[13px] text-green-600 font-medium">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Email updated to {newEmail}
                </div>
              </div>
            ) : emailStep === "otp" ? (
              <div className="mt-1.5 space-y-2">
                <p className="text-[11px] text-muted-foreground">
                  Enter the 6-digit code sent to <span className="font-medium text-foreground">{newEmail}</span>
                </p>
                <div className="flex items-center gap-2" onPaste={handleOtpPaste}>
                  <div className="flex gap-1.5">
                    {emailOtp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className="h-9 w-8 rounded-lg border border-border bg-background text-center text-[14px] font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    ))}
                  </div>
                  <button
                    onClick={handleVerifyEmailOtp}
                    disabled={emailLoading || emailOtp.join("").length !== 6}
                    className="rounded-lg bg-foreground text-background px-3 py-2 text-[12px] font-medium hover:opacity-90 transition-all disabled:opacity-40"
                  >
                    {emailLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                  </button>
                </div>
                <button
                  onClick={() => { setEmailStep("idle"); setEmailOtp(["", "", "", "", "", ""]); }}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Change email
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-1.5">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-foreground/10 transition-shadow"
                />
                <button
                  onClick={handleSendEmailOtp}
                  disabled={emailLoading || !newEmail || newEmail === user?.email}
                  className="shrink-0 rounded-lg bg-foreground text-background px-3 py-2 text-[12px] font-medium hover:opacity-90 transition-all disabled:opacity-40"
                >
                  {emailLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send code"}
                </button>
              </div>
            )}
            {emailStep === "idle" && user?.email && !newEmail && (
              <p className="text-[11px] text-muted-foreground mt-1">Current: {user.email}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-3">
            <button onClick={() => { setEditSection(null); setEmailStep("idle"); setNewEmail(""); setEmailOtp(["", "", "", "", "", ""]); }}
              className="rounded-lg border border-border px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-secondary/50 transition-colors">Cancel</button>
            <button onClick={saveSection} disabled={updateBrand.isPending}
              className="rounded-lg bg-foreground text-background px-4 py-1.5 text-[12px] font-medium hover:opacity-90 transition-all disabled:opacity-50">
              {updateBrand.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
            </button>
          </div>
        </div>
      )}

      {/* Subtitle */}
      <p className="text-[12px] text-muted-foreground mt-3 mb-4">
        This is the information PostWeekly's AI uses to create content that matches your brand.
      </p>

      {/* ─── Two-Column Cards Grid ───────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ── Brand Details ────────────────────────────────────────── */}
        <ProfileCard
          icon={<CardIcon bg="bg-orange-50" color="text-orange-500"><Palette className="h-4 w-4" /></CardIcon>}
          title="Brand details"
          subtitle="Basic information about your brand."
          editing={editSection === "details"}
          onEdit={() => setEditSection(editSection === "details" ? null : "details")}
          onSave={saveSection}
          saving={updateBrand.isPending}
        >
          {editSection === "details" ? (
            <div className="space-y-2.5 animate-in fade-in duration-200">
              <EditField label="Brand name" value={form.name} onChange={(v) => set("name", v)} />
              <EditField label="Tagline" value={form.description} onChange={(v) => set("description", v)} placeholder="e.g. Premium minimal fragrances" />
              <EditField label="Website" value={form.websiteUrl} onChange={(v) => set("websiteUrl", v)} placeholder="https://yourbrand.com" />
              <EditField label="Target audience" value={form.targetAudience} onChange={(v) => set("targetAudience", v)} placeholder="e.g. Young professionals, fragrance lovers" />
            </div>
          ) : (
            <div>
              <DataRow label="Brand name" value={brand.name} />
              <DataRow label="Tagline" value={brand.description || "—"} />
              <DataRow label="Instagram" value={igConnected && igUsername ? `@${igUsername}` : "—"} />
              <DataRow label="Website" value={websiteDisplay || "—"} />
              <DataRow label="Timezone" value={tzString} isLast />
            </div>
          )}
        </ProfileCard>

        {/* ── Brand Voice & Content ────────────────────────────────── */}
        <ProfileCard
          icon={<CardIcon bg="bg-amber-50" color="text-amber-600"><MessageSquare className="h-4 w-4" /></CardIcon>}
          title="Brand voice & content"
          subtitle="How the AI should write for your brand."
          editing={editSection === "voice"}
          onEdit={() => setEditSection(editSection === "voice" ? null : "voice")}
          onSave={saveSection}
          saving={updateBrand.isPending}
          accentBorder
        >
          {editSection === "voice" ? (
            <div className="space-y-3 animate-in fade-in duration-200">
              <ChipGroup label="Vibe" items={VIBES.map(v => v.label)} ids={VIBES.map(v => v.id)} selected={form.brandVibe} onSelect={(id) => set("brandVibe", id)} />
              <ChipGroup label="Language" items={LANGUAGES_LIST.map(l => l.label)} ids={LANGUAGES_LIST.map(l => l.id)} selected={form.languageStyle} onSelect={(id) => set("languageStyle", id)} />
              <ChipGroup label="Caption length" items={CAPTION_LENGTHS} ids={CAPTION_LENGTHS} selected={form.captionLengthMode} onSelect={(id) => set("captionLengthMode", id)} />
              <ChipGroup label="Call to action" items={CTA_OPTIONS} ids={CTA_OPTIONS} selected={form.ctaPreference} onSelect={(id) => set("ctaPreference", id)} />
            </div>
          ) : (
            <div>
              <DataRow icon={<Palette className="h-3.5 w-3.5" />} label="Brand voice" value={form.brandVibe || "—"} />
              <DataRow icon={<Languages className="h-3.5 w-3.5" />} label="Language" value={form.languageStyle || "—"} />
              <DataRow icon={<AlignLeft className="h-3.5 w-3.5" />} label="Caption length" value={form.captionLengthMode || "—"} />
              <DataRow icon={<MessageSquare className="h-3.5 w-3.5" />} label="Content style" value={contentStyle} />
              <DataRow icon={<Users className="h-3.5 w-3.5" />} label="Audience" value={form.targetAudience || "—"} isLast />
            </div>
          )}
        </ProfileCard>

        {/* ── Connected Accounts ───────────────────────────────────── */}
        <ProfileCard
          icon={<CardIcon bg="bg-blue-50" color="text-blue-500"><Link2 className="h-4 w-4" /></CardIcon>}
          title="Connected accounts"
          subtitle="Manage your connected social accounts."
        >
          <div className="flex items-center justify-between py-2.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
                <Instagram className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-[13px] font-medium text-foreground">Instagram</p>
                <p className="text-[11px] text-muted-foreground">
                  {igConnected ? `@${igUsername}` : "Not connected"}
                </p>
              </div>
            </div>
            {igConnected ? (
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-green-600">
                  Connected <CheckCircle className="h-3.5 w-3.5" />
                </span>
                <button onClick={() => disconnectSocial.mutate()}
                  className="rounded-lg border border-border px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors">
                  Manage
                </button>
              </div>
            ) : (
              <button onClick={() => connectIg.mutate()}
                className="rounded-lg bg-foreground px-4 py-1.5 text-[12px] font-medium text-background hover:opacity-90 transition-all">
                Connect
              </button>
            )}
          </div>
          <button className="flex items-center gap-2 py-2 text-[13px] text-muted-foreground hover:text-foreground transition-colors group">
            <Plus className="h-3.5 w-3.5 group-hover:rotate-90 transition-transform duration-200" />
            Connect another account
          </button>
        </ProfileCard>

        {/* ── Website Information ──────────────────────────────────── */}
        <ProfileCard
          icon={<CardIcon bg="bg-emerald-50" color="text-emerald-600"><Globe className="h-4 w-4" /></CardIcon>}
          title="Website information"
          subtitle="The AI uses your website to understand your brand better."
          headerAction={
            <button
              onClick={async () => {
                if (!form.websiteUrl) return;
                if (form.websiteUrl !== brand.websiteUrl) await updateBrand.mutateAsync({ websiteUrl: form.websiteUrl });
                await ingestWebsite.mutateAsync(form.websiteUrl);
              }}
              disabled={!form.websiteUrl || ingestWebsite.isPending}
              className="shrink-0 flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors disabled:opacity-40"
            >
              {ingestWebsite.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              Re-analyze
            </button>
          }
        >
          {brand.websiteUrl ? (
            <div>
              {brand.brandContextSummary ? (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-green-50/50 border border-green-100/80">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500 mt-0.5">
                    <Check className="h-3 w-3 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-medium text-foreground">Website connected</p>
                        <p className="text-[12px] text-muted-foreground">{websiteDisplay}</p>
                      </div>
                      <button className="shrink-0 flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors">
                        <Pencil className="h-3 w-3" />
                        Adv insights
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Last analyzed on {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 py-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <p className="text-[13px] text-muted-foreground">{websiteDisplay}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input type="url" value={form.websiteUrl} onChange={(e) => set("websiteUrl", e.target.value)} placeholder="https://yourbrand.com"
                  className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-foreground/10 transition-shadow" />
              </div>
              <button
                onClick={async () => { if (!form.websiteUrl) return; await updateBrand.mutateAsync({ websiteUrl: form.websiteUrl }); await ingestWebsite.mutateAsync(form.websiteUrl); }}
                disabled={!form.websiteUrl || ingestWebsite.isPending}
                className="shrink-0 rounded-xl bg-foreground text-background px-4 py-2 text-[12px] font-medium hover:opacity-90 transition-all disabled:opacity-40">
                {ingestWebsite.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Analyze"}
              </button>
            </div>
          )}
        </ProfileCard>
      </div>

      {/* ─── Brand Assets — uses Instagram profile pic as logo ────── */}
      <div className="mt-3 rounded-2xl border border-border/60 bg-card p-4">
        <div className="flex items-center gap-3 mb-3">
          <CardIcon bg="bg-violet-50" color="text-violet-500"><Upload className="h-4 w-4" /></CardIcon>
          <div>
            <p className="text-[14px] font-semibold text-foreground">Brand assets</p>
            <p className="text-[11px] text-muted-foreground">Logos and other brand assets used in your content.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">

          {/* Instagram profile pic as brand asset */}
          {brandAssets.map((asset, i) => (
            <div key={i} className="h-[72px] w-[72px] rounded-xl border-2 border-border/60 overflow-hidden shrink-0 transition-all hover:border-foreground/20 hover:shadow-sm">
              <img src={asset.src} alt={asset.label} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            </div>
          ))}

          {/* Add asset */}
          <button className="flex h-[72px] w-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border/60 text-muted-foreground transition-all hover:border-foreground/30 hover:text-foreground hover:bg-secondary/20 group shrink-0">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform duration-200" />
            <span className="text-[10px] font-medium">Add asset</span>
          </button>
        </div>

        <p className="text-[11px] text-muted-foreground mt-3">
          These assets may be used when relevant to your content.
        </p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Sub-Components
   ═══════════════════════════════════════════════════════════════════════════ */

function CardIcon({ bg, color, children }: { bg: string; color: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg shrink-0", bg, color)}>
      {children}
    </div>
  );
}

function ProfileCard({
  icon, title, subtitle, children,
  editing, onEdit, onSave, saving, headerAction, accentBorder,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  editing?: boolean;
  onEdit?: () => void;
  onSave?: () => void;
  saving?: boolean;
  headerAction?: React.ReactNode;
  accentBorder?: boolean;
}) {
  return (
    <div className={cn(
      "rounded-2xl border bg-card p-4 transition-shadow duration-200 hover:shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]",
      accentBorder ? "border-amber-200/60" : "border-border/60"
    )}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          {icon}
          <div>
            <p className="text-[13px] font-semibold text-foreground">{title}</p>
            <p className="text-[11px] text-muted-foreground leading-tight">{subtitle}</p>
          </div>
        </div>
        {headerAction ? headerAction : onEdit ? (
          <button
            onClick={editing ? onSave : onEdit}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : editing ? (
              <><Check className="h-3 w-3" /> Save</>
            ) : (
              <><Pencil className="h-3 w-3" /> Edit</>
            )}
          </button>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function DataRow({
  icon, label, value, isLast,
}: {
  icon?: React.ReactNode;
  label: React.ReactNode;
  value: string;
  isLast?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between py-2.5", !isLast && "border-b border-border/40")}>
      <span className="text-[12px] text-muted-foreground flex items-center gap-1.5">
        {icon && <span className="text-muted-foreground/70">{icon}</span>}
        {label}
      </span>
      <span className="text-[12px] font-medium text-foreground text-right max-w-[55%] truncate">{value}</span>
    </div>
  );
}

function EditField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] font-medium text-muted-foreground">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-foreground/10 transition-shadow" />
    </div>
  );
}

function ChipGroup({ label, items, ids, selected, onSelect }: {
  label: string; items: string[]; ids: string[]; selected: string; onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <button key={ids[i]} onClick={() => onSelect(ids[i])}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-150",
              selected === ids[i]
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
            )}>
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
