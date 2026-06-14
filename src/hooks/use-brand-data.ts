import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export interface ProductImage {
  id: string;
  url: string;
  filename: string;
  productId: string;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  brandId: string;
  images: ProductImage[];
  posts?: Pick<Post, "id" | "status" | "imageUrl" | "createdAt" | "scheduledAt">[];
  createdAt: string;
}

export interface Post {
  id: string;
  scheduledAt: string;
  timeSlot: string;
  caption: string;
  imageUrl: string | null;
  category: string;
  status: string;
  hook: string | null;
  queuedAt: string | null;
  parkedAt: string | null;
  publishedAt: string | null;
  igMediaId: string | null;
  instagramPermalink: string | null;
  planId: string;
  productId: string | null;
  product?: Product;
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  startDate: string;
  weeks: number;
  frequency: string;
  goal: string | null;
  focusProductId: string | null;
  status: string;
  brandId: string;
  posts: Post[];
  createdAt: string;
}

export interface Brand {
  id: string;
  name: string;
  description: string | null;
  tone: string;
  logoUrl: string | null;
  userId: string;
  products: Product[];
  _count?: { products: number; plans: number };
  instagramConnection?: { username: string | null } | null;
  brandVibe: string | null;
  targetAudience: string | null;
  brandLocation: string | null;
  languageStyle: string | null;
  ctaPreference: string | null;
  captionLengthMode: string | null;
  avoidWords: string | null;
  brandKeywords: string | null;
  websiteUrl: string | null;
  brandContextSummary: string | null;
  brandClaims: string | null;
  onboardingComplete: boolean;
  targetAudienceTags: string | null;
  targetAudienceNote: string | null;
  primaryMarket: string | null;
  primaryMarketCity: string | null;
  captionLanguage: string | null;
  keywordsToWeave: string | null;
  doNotSayList: string | null;
  onboardingCompletedAt: string | null;
  postingFrequency: string;
  postingGoal: string | null;
  postingMorningHour?: number;
  postingMorningMinute?: number;
  postingEveningHour?: number;
  postingEveningMinute?: number;
}

export interface ParsedPostingSchedule {
  frequency: string;
  postingMorningHour: number;
  postingMorningMinute: number;
  postingEveningHour: number | null;
  postingEveningMinute: number | null;
}

export interface WebsiteIngestionResult {
  brand: Brand;
  extracted: {
    brandContextSummary: string;
    brandKeywords: string;
    brandClaims: string;
    avoidWords: string;
    ctaDefault: string | null;
    locationHint: string | null;
  };
}

// ─── Brand hooks ────────────────────────────────────────────────────────────

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: () => api.get<Brand[]>("/api/brands"),
  });
}

export function useActiveBrand() {
  const { data: brands, ...rest } = useBrands();
  return { brand: brands?.[0] || null, brands, ...rest };
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; tone?: string }) =>
      api.post<Brand>("/api/brands", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Brand created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateBrand(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Brand>) =>
      api.patch<Brand>(`/api/brands/${brandId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Posting rhythm updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useParsePostingSchedule(brandId: string | undefined) {
  return useMutation({
    mutationFn: (prompt: string) =>
      api.post<ParsedPostingSchedule>(`/api/brands/${brandId}/parse-posting-schedule`, {
        prompt,
      }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useIngestWebsite(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (websiteUrl: string) =>
      api.post<WebsiteIngestionResult>(`/api/brands/${brandId}/ingest-website`, { websiteUrl }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Website analyzed", { description: "Brand context has been extracted." });
    },
    onError: (e: Error) => toast.error(`Could not analyze website: ${e.message}`),
  });
}

// ─── Product hooks ──────────────────────────────────────────────────────────

export function useProducts(brandId: string | undefined) {
  return useQuery({
    queryKey: ["products", brandId],
    queryFn: () => api.get<Product[]>(`/api/products/${brandId}`),
    enabled: !!brandId,
  });
}

export function useCreateProduct(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string }) =>
      api.post<Product>(`/api/products/${brandId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", brandId] });
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Product added");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateProduct(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      data,
    }: {
      productId: string;
      data: { name?: string; description?: string };
    }) => api.patch<Product>(`/api/products/${brandId}/${productId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", brandId] });
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Product updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteProduct(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) =>
      api.delete(`/api/products/${brandId}/${productId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", brandId] });
      qc.invalidateQueries({ queryKey: ["brands"] });
      toast.success("Product deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteProductImage(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageId: string) => api.delete(`/api/product-images/${imageId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", brandId] });
      qc.invalidateQueries({ queryKey: ["brands"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUploadProductImage(productId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      return api.upload<ProductImage>(`/api/product-images/upload/${productId}`, formData);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["brands"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

// ─── Plan hooks ─────────────────────────────────────────────────────────────

export interface GeneratePlanInput {
  productIds: string[];
  frequency: "3_per_week" | "5_per_week" | "daily" | "twice_daily";
  goal?: "stay_consistent" | "launch_product" | "increase_sales" | "build_brand";
  focusProductId?: string;
  weeks: 1 | 2;
  weekOffset?: 0 | 1;
}

export function useCurrentPlan(brandId: string | undefined) {
  return useQuery({
    queryKey: ["plan", "current", brandId],
    queryFn: () => api.get<Plan | null>(`/api/plans/${brandId}/current`),
    enabled: !!brandId,
  });
}

export function usePlans(brandId: string | undefined) {
  return useQuery({
    queryKey: ["plans", brandId],
    queryFn: () => api.get<Plan[]>(`/api/plans/${brandId}`),
    enabled: !!brandId,
  });
}

export function useGeneratePlan(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: GeneratePlanInput) =>
      api.post<Plan>(`/api/plans/${brandId}/generate`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success("Plan created", { description: "Your content is ready for review." });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useGenerateNextBatch(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<Plan>(`/api/plans/${brandId}/generate-next-batch`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success("New batch ready", { description: "Your next posts are ready for review." });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeletePlan(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => api.delete(`/api/plans/${planId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success("Plan deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => api.delete(`/api/posts/${postId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

// ─── Post hooks ─────────────────────────────────────────────────────────────

export function useUpdatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      postId,
      data,
    }: {
      postId: string;
      data: {
        caption?: string;
        status?: string;
        park?: boolean;
        scheduledAt?: string;
        timeSlot?: string;
      };
    }) => api.patch<Post>(`/api/posts/${postId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export type RegenerateMode = "caption" | "image" | "both";

function patchPostInPlans(plans: Plan[] | undefined, updated: Post): Plan[] | undefined {
  if (!plans) return plans;
  return plans.map((plan) => ({
    ...plan,
    posts: plan.posts.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)),
  }));
}

export function useRegeneratePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      postId,
      mode,
      instructions,
    }: {
      postId: string;
      mode: RegenerateMode;
      instructions?: string;
    }) =>
      api.post<Post>(
        `/api/posts/${postId}/rewrite`,
        { mode, instructions: instructions?.trim() || undefined },
        { timeoutMs: 240_000 }
      ),
    onSuccess: (updated, { mode }) => {
      qc.setQueriesData<Plan[]>({ queryKey: ["plans"] }, (old) => patchPostInPlans(old, updated));
      qc.setQueriesData<Plan | null>({ queryKey: ["plan", "current"] }, (old) => {
        if (!old) return old;
        return {
          ...old,
          posts: old.posts.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)),
        };
      });
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      const label =
        mode === "caption" ? "Caption recreated" :
        mode === "image" ? "Image recreated" :
        "Post recreated";
      toast.success(label);
    },
    onError: (e: Error) => toast.error(e.message || "Failed to recreate post"),
  });
}

/** @deprecated Use useRegeneratePost */
export function useRewritePost() {
  const regenerate = useRegeneratePost();
  return {
    ...regenerate,
    mutate: (postId: string, options?: Parameters<typeof regenerate.mutate>[1]) =>
      regenerate.mutate({ postId, mode: "both" }, options),
    mutateAsync: (postId: string) =>
      regenerate.mutateAsync({ postId, mode: "both" }),
  };
}

// ─── Dashboard stats ────────────────────────────────────────────────────────

export function useDashboardStats(brandId: string | undefined) {
  const { data: products } = useProducts(brandId);
  const { data: plans } = usePlans(brandId);

  const totalPosts = plans?.reduce((acc, p) => acc + p.posts.length, 0) || 0;
  const currentPlan = plans?.[0];
  const postsThisWeek = currentPlan?.posts.length || 0;
  const approvedThisWeek = currentPlan?.posts.filter((p) => p.status === "approved").length || 0;
  const weekStreak = plans?.length || 0;

  return {
    productsCount: products?.length || 0,
    postsThisWeek,
    approvedThisWeek,
    totalPosts,
    weekStreak,
    plans: plans || [],
  };
}
