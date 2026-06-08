import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, CalendarDays, LayoutGrid, Package, User, ChevronLeft, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveBrand } from "@/hooks/use-brand-data";
import { signOut, useAuthState } from "@/lib/auth-client";
import { useEffect, useState, useRef } from "react";
import BrandOnboarding from "@/components/brand/BrandOnboarding";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/plan", label: "Plan", icon: CalendarDays },
  { to: "/schedule", label: "Schedule", icon: LayoutGrid },
  { to: "/products", label: "Products", icon: Package },
  { to: "/profile", label: "Profile", icon: User },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { brand, isLoading } = useActiveBrand();
  const { user } = useAuthState();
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

      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-30 flex h-full w-[220px] flex-col border-r border-border/60 bg-card">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5">
          <img src="/postweekly-logo.png" alt="postweekly" className="h-7 w-7 rounded-lg" />
          <span className="text-[14px] font-semibold tracking-tight text-foreground">postweekly</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 pt-2">
          <div className="space-y-0.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all",
                    isActive
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Brand + account at bottom */}
        <div className="border-t border-border/60 px-4 py-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
              {brand.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-foreground truncate">{brand.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email || brand.brandVibe || "Brand"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 pl-[220px]">
        {/* Top bar with back button */}
        {showBackButton && (
          <div className="sticky top-0 z-20 border-b border-border/40 bg-background/95 backdrop-blur-sm px-8 py-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </button>
          </div>
        )}
        <div className="mx-auto max-w-5xl px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
