import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import {
  generatePlanSchema,
  POST_CATEGORIES,
  FREQUENCY_DAYS,
  DEFAULT_TIMES,
  type PostCategory,
  type Frequency,
  type Goal,
} from "../types.js";
import { getRandomHooks } from "../utils/hooks.js";
import { generateText } from "../utils/llm.js";
import { generatePostImage } from "../utils/image-generation.js";
import { sanitizeCaption } from "../utils/caption.js";

const plans = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

function getWeekStart(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const weekStart = new Date(now.setDate(diff));
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

function addWeeks(date: Date, weeks: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + weeks * 7);
  result.setHours(0, 0, 0, 0);
  return result;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

type PlanWithPosts = {
  id: string;
  startDate: Date;
  weeks: number;
  frequency: string;
  posts: { scheduledAt: Date; timeSlot: string; status: string }[];
};

type BrandPostingTimes = {
  postingMorningHour: number;
  postingMorningMinute: number;
  postingEveningHour: number;
  postingEveningMinute: number;
};

const DEFAULT_BRAND_TIMES: BrandPostingTimes = {
  postingMorningHour: DEFAULT_TIMES.morning.hour,
  postingMorningMinute: DEFAULT_TIMES.morning.minute,
  postingEveningHour: DEFAULT_TIMES.evening.hour,
  postingEveningMinute: DEFAULT_TIMES.evening.minute,
};

function isPlanBatchComplete(plan: PlanWithPosts, brandTimes = DEFAULT_BRAND_TIMES): boolean {
  const slots = buildSchedule(
    plan.startDate,
    plan.frequency as Frequency,
    plan.weeks,
    brandTimes
  );
  return slots.every((slot) => {
    const post = plan.posts.find(
      (p) =>
        isSameCalendarDay(new Date(p.scheduledAt), slot.date) &&
        p.timeSlot === slot.timeSlot
    );
    return post && (post.status === "scheduled" || post.status === "published");
  });
}

const planInclude = {
  posts: {
    include: { product: { include: { images: true } } },
    orderBy: { scheduledAt: "asc" as const },
  },
};

type BrandWithProducts = {
  tone: string;
  brandVibe: string | null;
  targetAudience: string | null;
  brandLocation: string | null;
  languageStyle: string | null;
  ctaPreference: string | null;
  captionLengthMode: string | null;
  avoidWords: string | null;
  brandKeywords: string | null;
  brandContextSummary: string | null;
  brandClaims: string | null;
  products: {
    id: string;
    name: string;
    description: string | null;
    images: { url: string }[];
  }[];
};

async function generatePlanPosts(
  brand: BrandWithProducts & BrandPostingTimes,
  planId: string,
  weekStart: Date,
  frequency: Frequency,
  weeks: number,
  goal: Goal | undefined,
  productIds: string[],
  focusProductId?: string | null
) {
  const validProducts = brand.products.filter((p) => productIds.includes(p.id));
  if (validProducts.length === 0) {
    throw new Error("NO_PRODUCTS");
  }

  const slots = buildSchedule(weekStart, frequency, weeks, {
    postingMorningHour: brand.postingMorningHour,
    postingMorningMinute: brand.postingMorningMinute,
    postingEveningHour: brand.postingEveningHour,
    postingEveningMinute: brand.postingEveningMinute,
  });
  const totalPosts = slots.length;
  const productAssignment = distributeProducts(
    totalPosts,
    validProducts.map((p) => p.id),
    focusProductId || undefined
  );
  const categories = getCategoryMix(goal, totalPosts);
  const hooks = getRandomHooks(totalPosts);

  const brandContext: BrandContext = {
    tone: brand.tone,
    brandVibe: brand.brandVibe,
    targetAudience: brand.targetAudience,
    brandLocation: brand.brandLocation,
    languageStyle: brand.languageStyle,
    ctaPreference: brand.ctaPreference,
    captionLengthMode: brand.captionLengthMode,
    avoidWords: brand.avoidWords,
    brandKeywords: brand.brandKeywords,
    brandContextSummary: brand.brandContextSummary,
    brandClaims: brand.brandClaims,
  };

  const postPromises = slots.map(async (slot, index) => {
    const assignedProductId = productAssignment[index];
    const product = validProducts.find((p) => p.id === assignedProductId) || validProducts[0];
    const productImageUrls = product.images.map((img) => img.url);
    const category = categories[index];
    const hook = hooks[index] || hooks[0];

    const [caption, imageUrl] = await Promise.all([
      generateCaption(product.name, product.description || "", category, hook, brandContext),
      getPostImage(product.name, product.description || "", category, brand.tone, productImageUrls),
    ]);

    return prisma.post.create({
      data: {
        scheduledAt: slot.date,
        timeSlot: slot.timeSlot,
        caption,
        imageUrl,
        category,
        hook,
        status: "draft",
        planId,
        productId: product.id,
      },
    });
  });

  await Promise.all(postPromises);
}

// ─── CTA Pool ─────────────────────────────────────────────────────────────────
const CTA_POOL = [
  "Shop now",
  "Tap the link in bio",
  "DM us to know more",
  "Save this for later",
  "Comment your thoughts",
  "Explore the full collection",
  "Order now",
  "Visit the link in bio",
];

function pickCTA(preferred?: string | null): string {
  if (preferred && preferred.trim()) return preferred.trim();
  return CTA_POOL[Math.floor(Math.random() * CTA_POOL.length)];
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// ─── Brand context ────────────────────────────────────────────────────────────
interface BrandContext {
  tone: string;
  brandVibe?: string | null;
  targetAudience?: string | null;
  brandLocation?: string | null;
  languageStyle?: string | null;
  ctaPreference?: string | null;
  captionLengthMode?: string | null;
  avoidWords?: string | null;
  brandKeywords?: string | null;
  brandContextSummary?: string | null;
  brandClaims?: string | null;
}

// ─── Scheduling ───────────────────────────────────────────────────────────────
interface ScheduleSlot {
  date: Date;
  timeSlot: "morning" | "evening";
}

function buildSchedule(
  startDate: Date,
  frequency: Frequency,
  weeks: number,
  brandTimes: BrandPostingTimes = DEFAULT_BRAND_TIMES
): ScheduleSlot[] {
  const slots: ScheduleSlot[] = [];
  const days = FREQUENCY_DAYS[frequency];
  const isTwiceDaily = frequency === "twice_daily";

  for (let w = 0; w < weeks; w++) {
    for (const dayOfWeek of days) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + ((dayOfWeek - 1 + 7) % 7));

      const morning = new Date(date);
      morning.setHours(brandTimes.postingMorningHour, brandTimes.postingMorningMinute, 0, 0);
      slots.push({ date: morning, timeSlot: "morning" });

      if (isTwiceDaily) {
        const evening = new Date(date);
        evening.setHours(brandTimes.postingEveningHour, brandTimes.postingEveningMinute, 0, 0);
        slots.push({ date: evening, timeSlot: "evening" });
      }
    }
  }

  return slots.sort((a, b) => a.date.getTime() - b.date.getTime());
}

// ─── Product distribution ─────────────────────────────────────────────────────
function distributeProducts(
  count: number,
  productIds: string[],
  focusProductId?: string
): string[] {
  if (productIds.length === 0) return [];

  if (focusProductId && productIds.includes(focusProductId)) {
    const focusCount = Math.ceil(count * 0.6);
    const otherIds = productIds.filter((id) => id !== focusProductId);
    const result: string[] = [];

    for (let i = 0; i < focusCount; i++) result.push(focusProductId);
    for (let i = 0; i < count - focusCount; i++) {
      result.push(otherIds.length > 0 ? otherIds[i % otherIds.length] : focusProductId);
    }

    // Shuffle so focus product isn't all at the start
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  return Array.from({ length: count }, (_, i) => productIds[i % productIds.length]);
}

// ─── Category mix based on goal ───────────────────────────────────────────────
function getCategoryMix(goal: Goal | undefined, count: number): PostCategory[] {
  const patterns: Record<string, PostCategory[]> = {
    stay_consistent: ["product", "lifestyle", "feature", "social_proof", "brand_story"],
    launch_product: ["product", "feature", "product", "lifestyle", "social_proof"],
    increase_sales: ["product", "social_proof", "offer", "feature", "lifestyle"],
    build_brand: ["brand_story", "lifestyle", "social_proof", "product", "feature"],
  };

  const pattern = patterns[goal || "stay_consistent"];
  return Array.from({ length: count }, (_, i) => pattern[i % pattern.length]);
}

// ─── Caption generation ───────────────────────────────────────────────────────
const CAPTION_SYSTEM_PROMPT =
  `You are an expert Instagram caption strategist for product-based brands. ` +
  `You write short, punchy, high-converting captions with a clear structure. ` +
  `You never use markdown. You never use em dashes (—). ` +
  `You always write exactly as instructed: hook line, 2-4 body lines, CTA, hashtags. ` +
  `No invented geography. No fluff. No over-writing.`;

function buildCaptionPrompt(
  productName: string,
  productDescription: string,
  category: PostCategory,
  hook: string,
  brand: BrandContext
): string {
  const cta = pickCTA(brand.ctaPreference);
  const wordLimit = brand.captionLengthMode === "Short" ? 80 : 120;
  const avoidList = brand.avoidWords?.trim()
    ? `Avoid these words entirely: ${brand.avoidWords}.`
    : "Avoid generic luxury words like sophisticated, premium, unforgettable, exquisite.";
  const keywordHint = brand.brandKeywords?.trim()
    ? `Naturally weave in 1-2 of these brand keywords if they fit: ${brand.brandKeywords}.`
    : "";
  const brandSummary = brand.brandContextSummary?.trim()
    ? `Brand summary: ${brand.brandContextSummary}`
    : "";
  const claimsHint = brand.brandClaims?.trim()
    ? `Key brand claims you can reference: ${brand.brandClaims}.`
    : "";

  const categoryGuidelines: Record<PostCategory, string> = {
    product:
      "Focus on one clear benefit or outcome. What does the customer get? Be specific, not vague.",
    lifestyle:
      "Show how this product fits naturally into the daily life of the target customer. Make it feel real, not aspirational fantasy.",
    feature:
      "Highlight one specific differentiator simply. What makes this product different from alternatives?",
    social_proof:
      "Write as a believable real customer voice. First-person, honest, no exaggeration. Like a friend recommending.",
    brand_story:
      "Short mission-driven insight. What does this brand stand for? Keep it grounded and authentic, not grand.",
    offer:
      "Create urgency around a deal or limited availability. Be direct, not salesy. State the offer clearly.",
  };

  return `You are writing an Instagram caption for a real product brand.

PRODUCT: "${productName}"
DESCRIPTION: ${productDescription || "a quality product"}
CATEGORY: ${category.replace("_", " ")}
BRAND VIBE: ${brand.brandVibe || brand.tone}
TARGET CUSTOMER: ${brand.targetAudience || "modern consumers"}
LOCATION: ${brand.brandLocation || "not specified — write regionally neutral"}
LANGUAGE STYLE: ${brand.languageStyle || "English"}
${brandSummary}
${claimsHint}

HOOK TO ADAPT (use this as inspiration for your opening line, do NOT copy it literally):
"${hook}"

CATEGORY GUIDELINE:
${categoryGuidelines[category]}

STRUCTURE — follow this exactly:
1. Hook line (opening) — under 125 characters, scroll-stopping, adapted from the hook above
2. 2 to 4 short body lines — each line under 100 characters, no long paragraphs
3. CTA line — use exactly: "${cta}"
4. 3 to 5 relevant hashtags on the last line

HARD RULES:
- Under ${wordLimit} words total
- No em dash (—) anywhere
- No markdown formatting
- No invented cities, countries, or travel scenarios unless the brand is actually from there
- Do NOT mention Paris, New York, London, or any Western city unless the brand location matches
- Write in ${brand.languageStyle || "English"} — natural for ${brand.brandLocation || "a modern brand"}
- ${avoidList}
- ${keywordHint}
- No filler openers like "Introducing" or "Imagine a world where"

Write only the caption. Nothing else.`;
}

async function generateCaption(
  productName: string,
  productDescription: string,
  category: PostCategory,
  hook: string,
  brand: BrandContext
): Promise<string> {
  const prompt = buildCaptionPrompt(productName, productDescription, category, hook, brand);
  const wordLimit = brand.captionLengthMode === "Short" ? 80 : 120;

  async function callModel(userPrompt: string): Promise<string> {
    try {
      return await generateText([
        { role: "system", content: CAPTION_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ]);
    } catch (error) {
      console.error("Caption generation error:", error);
      return `Discover ${productName}. ${pickCTA(brand.ctaPreference)} #${productName.replace(/\s+/g, "")}`;
    }
  }

  let caption = await callModel(prompt);

  if (countWords(caption) > wordLimit + 10) {
    console.warn(`Caption too long (${countWords(caption)} words), compressing...`);
    const compressionPrompt = `This caption is too long. Rewrite it in under ${wordLimit} words, keeping the exact same structure: hook line, 2-4 short body lines, CTA ("${pickCTA(brand.ctaPreference)}"), hashtags. No em dash. No markdown.\n\nOriginal:\n${caption}`;
    caption = await callModel(compressionPrompt);
  }

  return sanitizeCaption(caption);
}

// ─── Image helper ─────────────────────────────────────────────────────────────
async function getPostImage(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  productImageUrls: string[]
): Promise<string | null> {
  const referenceImage =
    productImageUrls.length > 0
      ? productImageUrls[Math.floor(Math.random() * productImageUrls.length)]
      : undefined;

  const aiImage = await generatePostImage(
    productName,
    productDescription,
    category,
    brandTone,
    referenceImage
  );
  if (aiImage) return aiImage;
  if (referenceImage) return referenceImage;
  return null;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// List all plans for a brand
plans.get("/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const planList = await prisma.plan.findMany({
    where: { brandId: brand.id },
    include: {
      posts: {
        include: { product: { include: { images: true } } },
        orderBy: { scheduledAt: "asc" },
      },
    },
    orderBy: { startDate: "desc" },
  });

  return c.json({ data: planList });
});

// Get current week's plan
plans.get("/:brandId/current", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const weekStart = getWeekStart();

  const plan = await prisma.plan.findFirst({
    where: { brandId: brand.id, startDate: weekStart },
    include: {
      posts: {
        include: { product: { include: { images: true } } },
        orderBy: { scheduledAt: "asc" },
      },
    },
  });

  return c.json({ data: plan });
});

// Generate a new plan
plans.post("/:brandId/generate", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
    include: { products: { include: { images: true } } },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = generatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const { productIds, frequency, goal, focusProductId, weeks, weekOffset } = parsed.data;

  // Verify all products belong to this brand
  const validProducts = brand.products.filter((p) => productIds.includes(p.id));
  if (validProducts.length === 0) {
    return c.json({ error: { message: "No valid products selected", code: "NO_PRODUCTS" } }, 400);
  }

  const weekStart = getWeekStart();
  if (weekOffset === 1) {
    weekStart.setDate(weekStart.getDate() + 7);
  }

  const existing = await prisma.plan.findFirst({
    where: { brandId: brand.id, startDate: weekStart },
  });
  if (existing) {
    const weekLabel = weekOffset === 1 ? "next week" : "this week";
    return c.json(
      { error: { message: `A plan already exists for ${weekLabel}`, code: "ALREADY_EXISTS" } },
      400
    );
  }

  const plan = await prisma.plan.create({
    data: {
      brandId: brand.id,
      startDate: weekStart,
      weeks,
      frequency,
      goal: goal || null,
      focusProductId: focusProductId || null,
      status: "generating",
    },
  });

  try {
    await generatePlanPosts(
      brand,
      plan.id,
      weekStart,
      frequency as Frequency,
      weeks,
      goal as Goal | undefined,
      productIds,
      focusProductId
    );
    await prisma.plan.update({ where: { id: plan.id }, data: { status: "ready" } });
  } catch (err) {
    await prisma.post.deleteMany({ where: { planId: plan.id } });
    await prisma.plan.delete({ where: { id: plan.id } });
    throw err;
  }

  const fullPlan = await prisma.plan.findUnique({
    where: { id: plan.id },
    include: planInclude,
  });

  return c.json({ data: fullPlan }, 201);
});

// Generate next batch (one-tap, uses brand cadence)
plans.post("/:brandId/generate-next-batch", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
    include: { products: { include: { images: true } } },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const allPlans = await prisma.plan.findMany({
    where: { brandId: brand.id },
    include: { posts: true },
    orderBy: { startDate: "asc" },
  });

  if (allPlans.length === 0) {
    return c.json({ error: { message: "No plans yet", code: "NO_PLANS" } }, 400);
  }

  const brandTimes: BrandPostingTimes = {
    postingMorningHour: brand.postingMorningHour,
    postingMorningMinute: brand.postingMorningMinute,
    postingEveningHour: brand.postingEveningHour,
    postingEveningMinute: brand.postingEveningMinute,
  };
  const incomplete = allPlans.find((p) => !isPlanBatchComplete(p, brandTimes));
  if (incomplete) {
    return c.json(
      {
        error: {
          message: "Finish queuing all posts in your current batch first",
          code: "BATCH_INCOMPLETE",
        },
      },
      400
    );
  }

  const latestPlan = allPlans[allPlans.length - 1];
  const nextWeekStart = addWeeks(new Date(latestPlan.startDate), latestPlan.weeks);

  const existing = await prisma.plan.findFirst({
    where: { brandId: brand.id, startDate: nextWeekStart },
    include: planInclude,
  });
  if (existing) {
    return c.json({ data: existing });
  }

  const frequency = (brand.postingFrequency || latestPlan.frequency) as Frequency;
  const goal = (brand.postingGoal || latestPlan.goal) as Goal | undefined;
  const productIds = [
    ...new Set(latestPlan.posts.map((p) => p.productId).filter(Boolean) as string[]),
  ];
  const resolvedProductIds =
    productIds.length > 0 ? productIds : brand.products.map((p) => p.id);
  if (resolvedProductIds.length === 0) {
    return c.json({ error: { message: "No products available", code: "NO_PRODUCTS" } }, 400);
  }

  const plan = await prisma.plan.create({
    data: {
      brandId: brand.id,
      startDate: nextWeekStart,
      weeks: 1,
      frequency,
      goal: goal || null,
      focusProductId: latestPlan.focusProductId,
      status: "generating",
    },
  });

  try {
    await generatePlanPosts(
      brand,
      plan.id,
      nextWeekStart,
      frequency,
      1,
      goal,
      resolvedProductIds,
      latestPlan.focusProductId
    );
    await prisma.plan.update({ where: { id: plan.id }, data: { status: "ready" } });
  } catch (err) {
    await prisma.post.deleteMany({ where: { planId: plan.id } });
    await prisma.plan.delete({ where: { id: plan.id } });
    console.error("Generate next batch error:", err);
    return c.json({ error: { message: "Failed to generate posts", code: "GENERATION_ERROR" } }, 500);
  }

  const fullPlan = await prisma.plan.findUnique({
    where: { id: plan.id },
    include: planInclude,
  });

  return c.json({ data: fullPlan }, 201);
});

// Delete a plan
plans.delete("/:planId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const plan = await prisma.plan.findFirst({
    where: {
      id: c.req.param("planId"),
      brand: { userId: user.id },
    },
  });
  if (!plan) return c.json({ error: { message: "Plan not found", code: "NOT_FOUND" } }, 404);

  await prisma.post.deleteMany({ where: { planId: plan.id } });
  await prisma.plan.delete({ where: { id: plan.id } });

  return c.json({ data: { success: true } });
});

export default plans;
