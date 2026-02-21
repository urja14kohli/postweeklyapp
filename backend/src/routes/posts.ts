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

  const [hook] = getRandomHooks(1);

  const prompt = `Rewrite this Instagram caption for "${post.product?.name || "product"}" (${post.product?.description || ""}).
Current caption: "${post.caption}"
Category: ${post.category.replace("_", " ")}
Brand tone: ${post.batch.brand.tone}
New hook to adapt: "${hook}"

Write a completely different caption, keeping the same product focus but with a fresh angle.
Under 200 words, include 3-5 hashtags. No markdown formatting.`;

  try {
    let newCaption: string;

    if (isGrokAvailable()) {
      try {
        newCaption = await grokChat([
          {
            role: "system",
            content: "You are an expert Instagram content writer. Rewrite captions with a fresh angle. Never use markdown. Always include hashtags.",
          },
          { role: "user", content: prompt },
        ]);
      } catch {
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const result = await model.generateContent(prompt);
        newCaption = result.response.text().trim();
      }
    } else {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent(prompt);
      newCaption = result.response.text().trim();
    }

    const productImageUrls = (post.product?.images || []).map((img: any) => img.url);
    const referenceImage = productImageUrls.length > 0
      ? productImageUrls[Math.floor(Math.random() * productImageUrls.length)]
      : undefined;

    const newImageUrl = await generatePostImage(
      post.product?.name || "product",
      post.product?.description || "",
      post.category as PostCategory,
      post.batch.brand.tone,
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
