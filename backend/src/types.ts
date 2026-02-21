import { z } from "zod";

export const createBrandSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  tone: z.string().max(50).optional(),
});

export const updateBrandSchema = createBrandSchema.partial();

export const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const updatePostSchema = z.object({
  caption: z.string().optional(),
  status: z.enum(["draft", "approved", "published"]).optional(),
  imageUrl: z.string().optional(),
});

export const generateBatchSchema = z.object({
  brandId: z.string().min(1),
});

export const regeneratePostSchema = z.object({
  postId: z.string().min(1),
  field: z.enum(["caption", "image"]),
});

export const POST_CATEGORIES = [
  "product",
  "lifestyle",
  "feature",
  "social_proof",
  "brand_story",
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
};
