import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, CalendarDays, LayoutGrid, Package, User, ChevronLeft, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveBrand } from "@/hooks/use-brand-data";
import { useSocialStatus } from "@/hooks/useInstagramConnection";
import { signOut, useAuthState } from "@/lib/auth-client";
import { useEffect, useState, useRef } from "react";
import BrandOnboarding from "@/components/brand/BrandOnboarding";
import NotificationBell from "./NotificationBell";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/plan", label: "Plan", icon: CalendarDays },
  { to: "/schedule", label: "Schedule", icon: LayoutGrid },
  { to: "/products", label: "Products", icon: Package },
  { to: "/profile", label: "Profile", icon: User },
];

const labelReveal =
  "max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:max-w-[160px] group-hover:opacity-100";

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { brand, isLoading } = useActiveBrand();
  const { data: socialStatus } = useSocialStatus(brand?.id);
  const { user } = useAuthState();
  const brandAvatarUrl = socialStatus?.instagram.profilePictureUrl ?? brand?.logoUrl ?? null;
  const [signingOut, setSigningOut] = useState(false);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const onboardingChecked = useRef(false);

  useEffect(() => {
    if (!isLoading && !brand) {
      navigate("/", { replace: true });
    }
    if (!isLoading && brand && !onboardingChecked.current) {
      onboardingChecked.current = true;
      const onboardingIncomplete =
        !brand.onboardingCompletedAt ||
        (brand.products.length === 0 && (brand._count?.plans ?? 0) === 0);
      if (onboardingIncomplete) {
        setShowOnboarding(true);
      }
    }
  }, [brand, isLoading, navigate]);

  if (isLoading || !brand) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  const showBackButton = location.pathname !== "/dashboard";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      window.location.href = "/login";
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {showOnboarding && (
        <BrandOnboarding
          brand={brand}
          onComplete={() => setShowOnboarding(false)}
        />
      )}

      {/* Sidebar — collapsed by default, expands on hover */}
      <aside className="group fixed left-0 top-0 z-30 flex h-full w-14 flex-col overflow-hidden border-r border-border/60 bg-card transition-[width,box-shadow] duration-300 ease-in-out hover:w-[220px] hover:shadow-lg">
        {/* Logo */}
        <div className="flex items-center justify-center py-5 group-hover:justify-start group-hover:gap-2.5 group-hover:px-5">
          <img src="/postweekly-logo.png" alt="postweekly" className="h-7 w-7 shrink-0 rounded-lg" />
          <span className={cn("hidden text-[14px] font-semibold tracking-tight text-foreground group-hover:inline", labelReveal)}>
            postweekly
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 pt-2 group-hover:px-3">
          <div className="space-y-0.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) =>
                  cn(
                    "mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-[13px] font-medium transition-all",
                    "group-hover:mx-0 group-hover:h-auto group-hover:w-full group-hover:justify-start group-hover:gap-3 group-hover:px-3 group-hover:py-2.5",
                    isActive
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className={cn("hidden group-hover:inline", labelReveal)}>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Brand + account at bottom */}
        <div className="space-y-3 border-t border-border/60 px-2 py-4 group-hover:px-4">
          <div className="flex items-center justify-center gap-2.5 group-hover:justify-start">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10">
              {brandAvatarUrl ? (
                <img src={brandAvatarUrl} alt={brand.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-[12px] font-bold text-primary">
                  {brand.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className={cn("min-w-0", labelReveal)}>
              <p className="truncate text-[12px] font-medium text-foreground">{brand.name}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {socialStatus?.instagram.connected && socialStatus.instagram.username
                  ? `@${socialStatus.instagram.username}`
                  : user?.email || brand.brandVibe || "Brand"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground disabled:opacity-50 group-hover:justify-start"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span className={labelReveal}>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 pl-14">
        {/* Top bar with back button & notifications */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/40 bg-background/95 px-5 py-3 backdrop-blur-sm">
          {showBackButton ? (
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <div /> /* Empty div for flex spacing when no back button */
          )}
          <NotificationBell />
        </div>
        <div className="px-5 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
