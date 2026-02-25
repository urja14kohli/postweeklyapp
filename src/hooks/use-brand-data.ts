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
  createdAt: string;
}

export interface Post {
  id: string;
  dayOfWeek: number;
  caption: string;
  imageUrl: string | null;
  category: string;
  status: string;
  hook: string | null;
  batchId: string;
  productId: string | null;
  product?: Product;
  createdAt: string;
}

export interface Batch {
  id: string;
  weekStart: string;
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
  _count?: { products: number; batches: number };
  instagramConnection?: { username: string | null } | null;
  // Onboarding / brand intelligence (legacy)
  brandVibe: string | null;
  targetAudience: string | null;
  brandLocation: string | null;
  languageStyle: string | null;
  ctaPreference: string | null;
  captionLengthMode: string | null;
  // Smart Controls
  avoidWords: string | null;
  brandKeywords: string | null;
  // Website ingestion
  websiteUrl: string | null;
  brandContextSummary: string | null;
  brandClaims: string | null;
  onboardingComplete: boolean;
  // Onboarding v2
  targetAudienceTags: string | null;     // JSON array as string
  targetAudienceNote: string | null;
  primaryMarket: string | null;
  primaryMarketCity: string | null;
  captionLanguage: string | null;
  keywordsToWeave: string | null;        // JSON array as string
  doNotSayList: string | null;           // JSON array as string
  onboardingCompletedAt: string | null;  // ISO timestamp or null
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
      toast.success("Brand created!");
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
      toast.success("Brand updated!");
    },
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
      toast.success("Website analyzed!", { description: "Brand context has been extracted and saved." });
    },
    onError: (e: Error) => toast.error(`Could not analyze website: ${e.message}`),
  });
}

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
      toast.success("Product added!", { description: "Your product has been added successfully." });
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

export function useCurrentBatch(brandId: string | undefined) {
  return useQuery({
    queryKey: ["batch", "current", brandId],
    queryFn: () => api.get<Batch | null>(`/api/batches/${brandId}/current`),
    enabled: !!brandId,
  });
}

export function useBatches(brandId: string | undefined) {
  return useQuery({
    queryKey: ["batches", brandId],
    queryFn: () => api.get<Batch[]>(`/api/batches/${brandId}`),
    enabled: !!brandId,
  });
}

export function useGenerateBatch(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<Batch>(`/api/batches/${brandId}/generate`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batch"] });
      qc.invalidateQueries({ queryKey: ["batches"] });
      toast.success("Posts generated!", { description: "Your weekly content is ready for review." });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteBatch(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string) => api.delete(`/api/batches/${batchId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batch"] });
      qc.invalidateQueries({ queryKey: ["batches"] });
      toast.success("Batch deleted — you can regenerate now.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, data }: { postId: string; data: { caption?: string; status?: string } }) =>
      api.patch<Post>(`/api/posts/${postId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batch"] });
      qc.invalidateQueries({ queryKey: ["batches"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRewritePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => api.post<Post>(`/api/posts/${postId}/rewrite`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batch"] });
      qc.invalidateQueries({ queryKey: ["batches"] });
      toast.success("Caption rewritten!");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDashboardStats(brandId: string | undefined) {
  const { data: products } = useProducts(brandId);
  const { data: batches } = useBatches(brandId);

  const totalPosts = batches?.reduce((acc, b) => acc + b.posts.length, 0) || 0;
  const currentBatch = batches?.[0];
  const postsThisWeek = currentBatch?.posts.length || 0;
  const approvedThisWeek = currentBatch?.posts.filter((p) => p.status === "approved").length || 0;
  const weekStreak = batches?.length || 0;

  return {
    productsCount: products?.length || 0,
    postsThisWeek,
    approvedThisWeek,
    totalPosts,
    weekStreak,
    batches: batches || [],
  };
}
