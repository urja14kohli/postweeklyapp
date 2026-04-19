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
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  if (brand) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-10">
          <img
            src="/postweekly-logo.png"
            alt="postweekly"
            className="h-11 w-11 rounded-xl mb-8"
          />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            What's your brand called?
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1.5 text-center">
            We'll set up everything else in the next few steps
          </p>
        </div>
        <BrandSetupForm />
      </div>
    </div>
  );
}
