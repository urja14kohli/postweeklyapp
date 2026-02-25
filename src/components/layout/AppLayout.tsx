import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, FileText, Sun, Moon, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveBrand } from "@/hooks/use-brand-data";
import { useEffect, useState, useRef } from "react";
import BrandOnboarding from "@/components/brand/BrandOnboarding";

// Settings is NOT in the main nav — it's a separate icon button in the header right
const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/products", label: "Products", icon: Package },
  { to: "/content", label: "Content", icon: FileText },
];

function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("theme") !== "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      root.classList.remove("light");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

export default function AppLayout() {
  const navigate = useNavigate();
  const { brand, isLoading } = useActiveBrand();
  const theme = useTheme();

  const [showOnboarding, setShowOnboarding] = useState(false);
  const onboardingChecked = useRef(false);

  useEffect(() => {
    if (!isLoading && !brand) {
      navigate("/", { replace: true });
    }
    if (!isLoading && brand && !onboardingChecked.current) {
      onboardingChecked.current = true;
      if (!brand.onboardingCompletedAt) {
        setShowOnboarding(true);
      }
    }
  }, [brand, isLoading, navigate]);

  if (isLoading || !brand) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {showOnboarding && (
        <BrandOnboarding
          brand={brand}
          onComplete={() => setShowOnboarding(false)}
        />
      )}

      <header className="sticky top-0 z-40 border-b border-border header-bg backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Brand identity */}
          <div className="flex items-center gap-3">
            <img src="/postweekly app logo zoomed.png" alt="PostWeekly" className="h-9 w-9" />
            <div>
              <p className="text-sm font-bold leading-tight">PostWeekly</p>
              <p className="text-xs text-muted-foreground">{brand.name}</p>
            </div>
          </div>

          {/* Main nav */}
          <nav className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: settings icon + theme toggle */}
          <div className="flex items-center gap-1">
            <NavLink
              to="/settings"
              title="Brand settings"
              className={({ isActive }) =>
                cn(
                  "flex h-9 w-9 items-center justify-center rounded-lg border border-border transition-colors",
                  isActive
                    ? "bg-secondary text-foreground border-foreground/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )
              }
            >
              <Settings className="h-4 w-4" />
            </NavLink>

            <button
              onClick={theme.toggle}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary"
            >
              {theme.dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
