import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { updatePostSchema, type PostCategory } from "../types.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../env.js";
import { getRandomHooks } from "../utils/hooks.js";
import { grokChat, isGrokAvailable } from "../utils/grok.js";
import { generatePostImage } from "../utils/image-generation.js";

const posts = new Hono();
const genAI = new GoogleGenerativeAI(env.GOOGLE_API_KEY);

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

const REWRITE_SYSTEM_PROMPT =
  `You are an expert Instagram caption strategist. ` +
  `You rewrite captions to be shorter, punchier, and more structured. ` +
  `You never use markdown. You never use em dashes (—). ` +
  `Structure: hook line, 2-4 short body lines, CTA, hashtags. ` +
  `No invented geography. No fluff.`;

function countWords(text: string): string {
  return `${text.split(/\s+/).filter(Boolean).length}`;
}

const CTA_POOL = [
  "Shop now",
  "Tap the link in bio",
  "DM us to know more",
  "Save this for later",
  "Comment your thoughts",
  "Explore the full collection",
];

posts.patch("/:postId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const post = await prisma.post.findFirst({
    where: {
      id: c.req.param("postId"),
      batch: { brand: { userId: user.id } },
    },
  });
  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = updatePostSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const updated = await prisma.post.update({
    where: { id: post.id },
    data: parsed.data,
    include: { product: { include: { images: true } } },
  });

  return c.json({ data: updated });
});

posts.post("/:postId/rewrite", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const post = await prisma.post.findFirst({
    where: {
      id: c.req.param("postId"),
      batch: { brand: { userId: user.id } },
    },
    include: {
      product: { include: { images: true } },
      batch: { include: { brand: true } },
    },
  });
  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  const brand = post.batch.brand;
  const [hook] = getRandomHooks(1);
  const cta = brand.ctaPreference?.trim() || CTA_POOL[Math.floor(Math.random() * CTA_POOL.length)];
  const wordLimit = brand.captionLengthMode === "Short" ? 80 : 120;
  const avoidList = brand.avoidWords?.trim()
    ? `Avoid these words: ${brand.avoidWords}.`
    : "Avoid generic words like sophisticated, premium, unforgettable.";

  const prompt = `Rewrite this Instagram caption completely for "${post.product?.name || "product"}" (${post.product?.description || ""}).

Current caption (for reference only — write something fresh):
"${post.caption}"

Category: ${post.category.replace("_", " ")}
Brand vibe: ${brand.brandVibe || brand.tone}
Target customer: ${brand.targetAudience || "modern consumers"}
Location: ${brand.brandLocation || "not specified"}
Language: ${brand.languageStyle || "English"}
New hook to adapt (use as inspiration, not literal copy): "${hook}"

STRUCTURE — follow exactly:
1. Hook line — under 125 characters, scroll-stopping
2. 2 to 4 short body lines
3. CTA line — use exactly: "${cta}"
4. 3 to 5 hashtags

RULES:
- Under ${wordLimit} words total
- No em dash (—)
- No markdown
- No invented cities or travel references unless brand is from there
- ${avoidList}
- Write in ${brand.languageStyle || "English"}, natural for ${brand.brandLocation || "the brand's region"}
- Write a completely different angle from the original

Write only the caption.`;

  try {
    let newCaption: string;

    async function callModel(p: string): Promise<string> {
      if (isGrokAvailable()) {
        try {
          return await grokChat([
            { role: "system", content: REWRITE_SYSTEM_PROMPT },
            { role: "user", content: p },
          ]);
        } catch {
          // fall through to Gemini
        }
      }
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent(`${REWRITE_SYSTEM_PROMPT}\n\n${p}`);
      return result.response.text().trim();
    }

    newCaption = await callModel(prompt);

    // Word count hard cap
    const wc = newCaption.split(/\s+/).filter(Boolean).length;
    if (wc > wordLimit + 10) {
      console.warn(`Rewrite too long (${wc} words), compressing...`);
      const compressionPrompt = `This caption is too long. Rewrite in under ${wordLimit} words, keeping: hook line, 2-4 short body lines, CTA ("${cta}"), hashtags. No em dash. No markdown.\n\nCaption:\n${newCaption}`;
      newCaption = await callModel(compressionPrompt);
    }

    const productImageUrls = (post.product?.images || []).map((img: any) => img.url);
    const referenceImage = productImageUrls.length > 0
      ? productImageUrls[Math.floor(Math.random() * productImageUrls.length)]
      : undefined;

    const newImageUrl = await generatePostImage(
      post.product?.name || "product",
      post.product?.description || "",
      post.category as PostCategory,
      brand.tone,
      referenceImage
    );

    const updated = await prisma.post.update({
      where: { id: post.id },
      data: {
        caption: newCaption,
        hook,
        ...(newImageUrl ? { imageUrl: newImageUrl } : {}),
      },
      include: { product: { include: { images: true } } },
    });

    return c.json({ data: updated });
  } catch (error) {
    console.error("Rewrite error:", error);
    return c.json({ error: { message: "Failed to rewrite caption", code: "AI_ERROR" } }, 500);
  }
});

export default posts;
