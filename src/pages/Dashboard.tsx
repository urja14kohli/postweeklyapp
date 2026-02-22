import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  LayoutGrid,
  Plus,
  Zap,
  ArrowRight,
  Settings,
  Package,
  FileText,
  CheckCircle,
  X,
  Instagram,
  Twitter,
  Linkedin,
  Bell,
  Palette,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActiveBrand, useDashboardStats } from "@/hooks/use-brand-data";
import { useSocialStatus, useConnectInstagram, useInstagramInsights } from "@/hooks/useInstagramConnection";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PostStreak from "@/components/analytics/PostStreak";
import InstagramInsights from "@/components/analytics/InstagramInsights";

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { brand } = useActiveBrand();
  const stats = useDashboardStats(brand?.id);
  const { data: socialStatus } = useSocialStatus(brand?.id);
  const { data: igInsights } = useInstagramInsights(brand?.id);
  const connectIg = useConnectInstagram(brand?.id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const queryClient = useQueryClient();
  const handledCallback = useRef(false);

  useEffect(() => {
    if (handledCallback.current) return;
    const igParam = searchParams.get("instagram");
    if (!igParam) return;
    handledCallback.current = true;
    setSearchParams({}, { replace: true });

    if (igParam === "connected") {
      (async () => {
        await queryClient.refetchQueries({ queryKey: ["social"] });
        await queryClient.refetchQueries({ queryKey: ["instagram"] });
        toast.success("Instagram & Facebook connected successfully!");
        setSettingsOpen(true);
      })();
    } else if (igParam === "error") {
      const reason = searchParams.get("reason") || "unknown";
      const messages: Record<string, string> = {
        no_pages: "No Facebook Page found. Create a Facebook Page and link your Instagram Business account to it.",
        no_ig_business: "No Instagram Business account found on your Facebook Page. Switch to a Professional account in Instagram settings.",
        token_failed: "Facebook authorization failed. Please try again.",
        missing_params: "Missing authorization data. Please try again.",
        exception: "Something went wrong. Please try again.",
      };
      toast.error(messages[reason] || `Connection failed: ${reason.replace(/_/g, " ")}`, { duration: 8000 });
    }
  }, [searchParams, setSearchParams, queryClient]);

  if (!brand) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {brand.name}</h1>
          <p className="text-sm text-muted-foreground">Your content overview.</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSettingsOpen(true)}
          className="text-muted-foreground"
        >
          <Settings className="h-5 w-5" />
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 glow-border">
        <PostStreak
          batches={stats.batches}
          weekStreak={stats.weekStreak}
          totalPosts={stats.totalPosts}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 glow-border-teal">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/20">
              <Package className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.productsCount}</p>
              <p className="text-sm text-muted-foreground">Products</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 glow-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/20">
              <FileText className="h-5 w-5 text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.postsThisWeek}</p>
              <p className="text-sm text-muted-foreground">Posts this week</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 glow-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/20">
              <Zap className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.approvedThisWeek}</p>
              <p className="text-sm text-muted-foreground">Approved</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Quick actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            onClick={() => navigate("/products")}
            className="flex items-center justify-between rounded-xl border border-border bg-card p-5 text-left transition-colors hover:bg-secondary glow-border"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">Add product</p>
                <p className="text-sm text-muted-foreground">Upload images</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </button>

          <button
            onClick={() => navigate("/content")}
            className="flex items-center justify-between rounded-xl border border-border bg-card p-5 text-left transition-colors hover:bg-secondary glow-border"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">Create posts</p>
                <p className="text-sm text-muted-foreground">This week's content</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {igInsights && <InstagramInsights data={igInsights} />}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Settings</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Brand
              </p>
              <button className="flex w-full items-center justify-between rounded-xl border border-border bg-secondary/50 p-4 text-left hover:bg-secondary transition-colors">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card text-xs font-bold">
                    {brand.name.slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-medium">{brand.name}</p>
                    <p className="text-sm text-muted-foreground">{brand.tone} Tone</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Connected Accounts
              </p>
              <div className="space-y-2">
                <div className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                  socialStatus?.instagram.connected
                    ? "border-green-500/30 bg-green-500/5"
                    : "border-border bg-secondary/50"
                }`}>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Instagram className="h-5 w-5" />
                      {socialStatus?.instagram.connected && (
                        <CheckCircle className="absolute -bottom-1 -right-1 h-3 w-3 text-green-400 fill-green-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">Instagram</p>
                      <p className="text-sm text-muted-foreground">
                        {socialStatus?.instagram.connected
                          ? `@${socialStatus.instagram.username}`
                          : "Not connected"}
                      </p>
                    </div>
                  </div>
                  {socialStatus?.instagram.connected ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                      Connected
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => connectIg.mutate()}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs"
                    >
                      Connect
                    </Button>
                  )}
                </div>

                <div className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                  socialStatus?.facebook.connected
                    ? "border-green-500/30 bg-green-500/5"
                    : "border-border bg-secondary/50"
                }`}>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                      {socialStatus?.facebook.connected && (
                        <CheckCircle className="absolute -bottom-1 -right-1 h-3 w-3 text-green-400 fill-green-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">Facebook</p>
                      <p className="text-sm text-muted-foreground">
                        {socialStatus?.facebook.connected
                          ? socialStatus.facebook.pageName || socialStatus.facebook.userName
                          : "Not connected"}
                      </p>
                    </div>
                  </div>
                  {socialStatus?.facebook.connected ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                      Connected
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => connectIg.mutate()}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                    >
                      Connect
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/50 p-4 opacity-60">
                  <div className="flex items-center gap-3">
                    <Twitter className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Twitter / X</p>
                      <p className="text-sm text-muted-foreground">Not connected</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">Coming soon</span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/50 p-4 opacity-60">
                  <div className="flex items-center gap-3">
                    <Linkedin className="h-5 w-5" />
                    <div>
                      <p className="font-medium">LinkedIn</p>
                      <p className="text-sm text-muted-foreground">Not connected</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">Coming soon</span>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Preferences
              </p>
              <div className="space-y-2">
                <button className="flex w-full items-center justify-between rounded-xl border border-border bg-secondary/50 p-4 text-left hover:bg-secondary transition-colors">
                  <div className="flex items-center gap-3">
                    <Bell className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Notifications</p>
                      <p className="text-sm text-muted-foreground">Manage alerts</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>

                <button className="flex w-full items-center justify-between rounded-xl border border-border bg-secondary/50 p-4 text-left hover:bg-secondary transition-colors">
                  <div className="flex items-center gap-3">
                    <Palette className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Brand Style</p>
                      <p className="text-sm text-muted-foreground">Colors and tone</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
