import { z } from "zod";

export const createBrandSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  tone: z.string().max(50).optional(),
  // Onboarding fields (legacy)
  brandVibe: z.string().max(60).optional(),
  targetAudience: z.string().max(200).optional(),
  brandLocation: z.string().max(100).optional(),
  languageStyle: z.string().max(50).optional(),
  ctaPreference: z.string().max(80).optional(),
  captionLengthMode: z.string().max(20).optional(),
  // Smart controls
  avoidWords: z.string().max(300).optional(),
  brandKeywords: z.string().max(300).optional(),
  // Website ingestion
  websiteUrl: z.string().max(300).optional(),
  brandContextSummary: z.string().max(2000).optional(),
  brandClaims: z.string().max(500).optional(),
  onboardingComplete: z.boolean().optional(),
  // Onboarding v2 fields
  targetAudienceTags: z.string().max(1000).optional(),   // JSON array as string
  targetAudienceNote: z.string().max(500).optional(),
  primaryMarket: z.string().max(100).optional(),
  primaryMarketCity: z.string().max(100).optional(),
  captionLanguage: z.string().max(50).optional(),
  keywordsToWeave: z.string().max(500).optional(),       // JSON array as string
  doNotSayList: z.string().max(500).optional(),          // JSON array as string
  onboardingCompletedAt: z.string().datetime().optional().nullable(),
});

export const updateBrandSchema = createBrandSchema.partial();

export const ingestWebsiteSchema = z.object({
  websiteUrl: z.string().url().max(300),
});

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
