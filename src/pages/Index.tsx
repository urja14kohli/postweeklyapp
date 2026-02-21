import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useActiveBrand } from "@/hooks/use-brand-data";
import BrandSetupForm from "@/components/brand/BrandSetupForm";

export default function Index() {
  const navigate = useNavigate();
  const { brand, isLoading } = useActiveBrand();

  useEffect(() => {
    if (!isLoading && brand) {
      navigate("/dashboard", { replace: true });
    }
  }, [brand, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (brand) return null;

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center space-y-3">
          <img
            src="/postweekly app logo zoomed.png"
            alt="PostWeekly"
            className="h-14 w-14"
          />
          <h1 className="text-2xl font-bold text-foreground">
            Set up your brand
          </h1>
          <p className="text-sm text-muted-foreground">
            Tell us about your brand to get started
          </p>
        </div>
        <BrandSetupForm />
      </div>
    </div>
  );
}
