import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../env.js";
import { POST_CATEGORIES, type PostCategory } from "../types.js";
import { getRandomHooks } from "../utils/hooks.js";
import { grokChat, isGrokAvailable } from "../utils/grok.js";
import { generatePostImage } from "../utils/image-generation.js";

const batches = new Hono();
const genAI = new GoogleGenerativeAI(env.GOOGLE_API_KEY);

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

const CAPTION_SYSTEM_PROMPT = `You are an expert Instagram content writer. You create engaging, scroll-stopping captions for product brands. You adapt hook templates naturally to fit the product. You never use markdown formatting. You always include 3-5 relevant hashtags at the end.`;

function buildCaptionPrompt(
  productName: string,
  productDescription: string,
  category: PostCategory,
  hook: string,
  brandTone: string
): string {
  return `Write an Instagram caption for a product called "${productName}" (${productDescription || "a premium product"}).

Category: ${category.replace("_", " ")}
Brand tone: ${brandTone}
Hook template to adapt: "${hook}"

Rules:
- Adapt the hook template to fit the product naturally
- Write in ${brandTone.toLowerCase()} tone
- For "product" category: highlight key features and benefits
- For "lifestyle" category: paint a picture of the lifestyle the product enables
- For "feature" category: deep-dive into a specific feature or benefit
- For "social_proof" category: write as a testimonial/personal story
- For "brand_story" category: tell the brand's origin story or mission
- Keep it under 200 words
- Include 3-5 relevant hashtags at the end
- Make it engaging and scroll-stopping
- Do NOT use markdown formatting

Write only the caption text, nothing else.`;
}

async function generateCaptionWithGrok(
  productName: string,
  productDescription: string,
  category: PostCategory,
  hook: string,
  brandTone: string
): Promise<string> {
  const prompt = buildCaptionPrompt(productName, productDescription, category, hook, brandTone);

  if (isGrokAvailable()) {
    try {
      return await grokChat([
        { role: "system", content: CAPTION_SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ]);
    } catch (err) {
      console.warn("Grok failed, falling back to Gemini:", err);
    }
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error("Caption generation error:", error);
    return `Discover ${productName} - ${productDescription || "your new favorite product"}. #${productName.replace(/\s+/g, "")}`;
  }
}

async function getPostImage(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  productImageUrls: string[]
): Promise<string | null> {
  const referenceImage = productImageUrls.length > 0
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

batches.get("/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const batchList = await prisma.batch.findMany({
    where: { brandId: brand.id },
    include: {
      posts: {
        include: { product: { include: { images: true } } },
        orderBy: { dayOfWeek: "asc" },
      },
    },
    orderBy: { weekStart: "desc" },
  });

  return c.json({ data: batchList });
});

batches.get("/:brandId/current", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const weekStart = getWeekStart();

  const batch = await prisma.batch.findFirst({
    where: { brandId: brand.id, weekStart },
    include: {
      posts: {
        include: { product: { include: { images: true } } },
        orderBy: { dayOfWeek: "asc" },
      },
    },
  });

  return c.json({ data: batch });
});

batches.post("/:brandId/generate", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
    include: { products: { include: { images: true } } },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  if (brand.products.length === 0) {
    return c.json({ error: { message: "Add at least one product first", code: "NO_PRODUCTS" } }, 400);
  }

  const weekStart = getWeekStart();

  const existing = await prisma.batch.findFirst({
    where: { brandId: brand.id, weekStart },
  });
  if (existing) {
    return c.json({ error: { message: "Batch already exists for this week", code: "ALREADY_EXISTS" } }, 400);
  }

  const batch = await prisma.batch.create({
    data: { weekStart, brandId: brand.id, status: "generating" },
  });

  const hooks = getRandomHooks(5);

  const postPromises = POST_CATEGORIES.map(async (category, index) => {
    const product = brand.products[index % brand.products.length];
    const productImageUrls = product.images.map((img) => img.url);
    const hook = hooks[index] || hooks[0];

    const [caption, imageUrl] = await Promise.all([
      generateCaptionWithGrok(
        product.name,
        product.description || "",
        category,
        hook,
        brand.tone
      ),
      getPostImage(
        product.name,
        product.description || "",
        category,
        brand.tone,
        productImageUrls
      ),
    ]);

    return prisma.post.create({
      data: {
        dayOfWeek: index,
        caption,
        imageUrl,
        category,
        hook,
        status: "draft",
        batchId: batch.id,
        productId: product.id,
      },
    });
  });

  await Promise.all(postPromises);

  await prisma.batch.update({
    where: { id: batch.id },
    data: { status: "ready" },
  });

  const fullBatch = await prisma.batch.findUnique({
    where: { id: batch.id },
    include: {
      posts: {
        include: { product: { include: { images: true } } },
        orderBy: { dayOfWeek: "asc" },
      },
    },
  });

  return c.json({ data: fullBatch }, 201);
});

batches.delete("/:batchId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const batch = await prisma.batch.findFirst({
    where: {
      id: c.req.param("batchId"),
      brand: { userId: user.id },
    },
  });
  if (!batch) return c.json({ error: { message: "Batch not found", code: "NOT_FOUND" } }, 404);

  await prisma.post.deleteMany({ where: { batchId: batch.id } });
  await prisma.batch.delete({ where: { id: batch.id } });

  return c.json({ data: { success: true } });
});

export default batches;
