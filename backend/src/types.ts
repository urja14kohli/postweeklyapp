import { z } from "zod";

export const createBrandSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  tone: z.string().max(50).optional(),
  brandVibe: z.string().max(60).optional(),
  targetAudience: z.string().max(200).optional(),
  brandLocation: z.string().max(100).optional(),
  languageStyle: z.string().max(50).optional(),
  ctaPreference: z.string().max(80).optional(),
  captionLengthMode: z.string().max(20).optional(),
  avoidWords: z.string().max(300).optional(),
  brandKeywords: z.string().max(300).optional(),
  websiteUrl: z.string().max(300).optional(),
  brandContextSummary: z.string().max(2000).optional(),
  brandClaims: z.string().max(500).optional(),
  onboardingComplete: z.boolean().optional(),
  targetAudienceTags: z.string().max(1000).optional(),
  targetAudienceNote: z.string().max(500).optional(),
  primaryMarket: z.string().max(100).optional(),
  primaryMarketCity: z.string().max(100).optional(),
  captionLanguage: z.string().max(50).optional(),
  keywordsToWeave: z.string().max(500).optional(),
  doNotSayList: z.string().max(500).optional(),
  onboardingCompletedAt: z.string().datetime().optional().nullable(),
  postingFrequency: z.enum(["3_per_week", "5_per_week", "daily", "twice_daily"]).optional(),
  postingGoal: z.enum(["stay_consistent", "launch_product", "increase_sales", "build_brand"]).optional(),
  postingMorningHour: z.number().int().min(0).max(23).optional(),
  postingMorningMinute: z.number().int().min(0).max(59).optional(),
  postingEveningHour: z.number().int().min(0).max(23).optional(),
  postingEveningMinute: z.number().int().min(0).max(59).optional(),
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
  status: z.enum(["draft", "approved", "scheduled", "published"]).optional(),
  imageUrl: z.string().optional(),
  park: z.boolean().optional(),
  scheduledAt: z.string().datetime().optional(),
  timeSlot: z.enum(["morning", "evening"]).optional(),
});

export const parsePostingScheduleSchema = z.object({
  prompt: z.string().min(1).max(500),
});

// ─── Plan / generation types ────────────────────────────────────────────────

export const FREQUENCIES = [
  "3_per_week",
  "5_per_week",
  "daily",
  "twice_daily",
] as const;

export type Frequency = (typeof FREQUENCIES)[number];

export const GOALS = [
  "stay_consistent",
  "launch_product",
  "increase_sales",
  "build_brand",
] as const;

export type Goal = (typeof GOALS)[number];

export const POST_CATEGORIES = [
  "product",
  "lifestyle",
  "feature",
  "social_proof",
  "brand_story",
  "offer",
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  product: "Product",
  lifestyle: "Lifestyle",
  feature: "Feature",
  social_proof: "Social Proof",
  brand_story: "Brand Story",
  offer: "Offer",
};

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const generatePlanSchema = z.object({
  productIds: z.array(z.string()).min(1, "Select at least one product"),
  frequency: z.enum(FREQUENCIES),
  goal: z.enum(GOALS).optional(),
  focusProductId: z.string().optional(),
  weeks: z.union([z.literal(1), z.literal(2)]).default(1),
  weekOffset: z.union([z.literal(0), z.literal(1)]).default(0),
});

export const regeneratePostSchema = z.object({
  mode: z.enum(["caption", "image", "both"]).default("both"),
  instructions: z.string().max(500).optional(),
});

export type GeneratePlanInput = z.infer<typeof generatePlanSchema>;

// ─── Scheduling helpers ─────────────────────────────────────────────────────

export const FREQUENCY_DAYS: Record<Frequency, number[]> = {
  "3_per_week": [1, 3, 5],          // Mon, Wed, Fri
  "5_per_week": [1, 2, 3, 4, 5],    // Mon-Fri
  daily: [0, 1, 2, 3, 4, 5, 6],     // Sun-Sat (ISO day mapped)
  twice_daily: [0, 1, 2, 3, 4, 5, 6],
};

export const DEFAULT_TIMES: Record<"morning" | "evening", { hour: number; minute: number }> = {
  morning: { hour: 11, minute: 0 },
  evening: { hour: 19, minute: 0 },
};

export interface BrandPostingTimes {
  postingMorningHour: number;
  postingMorningMinute: number;
  postingEveningHour: number;
  postingEveningMinute: number;
}

export function getBrandPostingTimes(brand: Partial<BrandPostingTimes>): BrandPostingTimes {
  return {
    postingMorningHour: brand.postingMorningHour ?? DEFAULT_TIMES.morning.hour,
    postingMorningMinute: brand.postingMorningMinute ?? DEFAULT_TIMES.morning.minute,
    postingEveningHour: brand.postingEveningHour ?? DEFAULT_TIMES.evening.hour,
    postingEveningMinute: brand.postingEveningMinute ?? DEFAULT_TIMES.evening.minute,
  };
}
