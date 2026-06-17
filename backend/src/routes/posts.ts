import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { updatePostSchema, regeneratePostSchema, type PostCategory } from "../types.js";
import { getRandomHooks } from "../utils/hooks.js";
import { generateText } from "../utils/llm.js";
import { generatePostImage } from "../utils/image-generation.js";
import { sanitizeCaption } from "../utils/caption.js";
import { getPostImageFile } from "../utils/post-image.js";

const posts = new Hono();

async function servePostImage(postId: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { imageUrl: true },
  });
  if (!post?.imageUrl) return null;

  const file = getPostImageFile(post.imageUrl);
  if (!file) return null;

  return new Response(Bun.file(file.filePath), {
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": "public, max-age=300",
    },
  });
}

// Public image endpoint for Instagram media fetch (no auth — post id is unguessable)
posts.get("/:postId/image", async (c) => {
  const response = await servePostImage(c.req.param("postId"));
  if (!response) {
    return c.json({ error: { message: "Image not found", code: "NOT_FOUND" } }, 404);
  }
  return response;
});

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
      plan: { brand: { userId: user.id } },
    },
  });
  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = updatePostSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const { park, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (data.caption !== undefined) data.caption = sanitizeCaption(data.caption as string);
  if (parsed.data.scheduledAt !== undefined) {
    data.scheduledAt = new Date(parsed.data.scheduledAt);
  }

  if (parsed.data.status !== undefined) {
    if (parsed.data.status === "scheduled" && post.status !== "scheduled") {
      data.queuedAt = post.queuedAt ?? new Date();
      data.parkedAt = null;
    } else if (parsed.data.status !== "scheduled" && post.status === "scheduled") {
      data.queuedAt = null;
    }
    if (parsed.data.status === "approved") {
      data.parkedAt = null;
    }
    if (parsed.data.status === "draft" && post.status === "scheduled") {
      data.parkedAt = new Date();
    }
  }

  if (parsed.data.park) {
    data.parkedAt = new Date();
  }

  const updated = await prisma.post.update({
    where: { id: post.id },
    data: data as Parameters<typeof prisma.post.update>[0]["data"],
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
      plan: { brand: { userId: user.id } },
    },
    include: {
      product: { include: { images: true } },
      plan: { include: { brand: true } },
    },
  });
  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  let mode: "caption" | "image" | "both" = "both";
  let instructions: string | undefined;
  try {
    const body = await c.req.json().catch(() => ({}));
    const parsed = regeneratePostSchema.safeParse(body);
    if (parsed.success) {
      mode = parsed.data.mode;
      instructions = parsed.data.instructions?.trim() || undefined;
    }
  } catch {
    // default both
  }

  const brand = post.plan.brand;

  try {
    const updateData: {
      caption?: string;
      hook?: string;
      imageUrl?: string;
    } = {};

    if (mode === "caption" || mode === "both") {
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
- All hashtags must be entirely lowercase (e.g. #fragranceset not #FragranceSet)
${instructions ? `\nUSER INSTRUCTIONS (follow carefully):\n${instructions}` : ""}

Write only the caption.`;

      async function callModel(p: string): Promise<string> {
        return generateText([
          { role: "system", content: REWRITE_SYSTEM_PROMPT },
          { role: "user", content: p },
        ]);
      }

      let newCaption = await callModel(prompt);

      const wc = newCaption.split(/\s+/).filter(Boolean).length;
      if (wc > wordLimit + 10) {
        const compressionPrompt = `This caption is too long. Rewrite in under ${wordLimit} words, keeping: hook line, 2-4 short body lines, CTA ("${cta}"), hashtags. No em dash. No markdown.\n\nCaption:\n${newCaption}`;
        newCaption = await callModel(compressionPrompt);
      }

      updateData.caption = sanitizeCaption(newCaption);
      updateData.hook = hook;
    }

    if (mode === "image" || mode === "both") {
      const productImageUrls = (post.product?.images || []).map((img: { url: string }) => img.url);
      const referenceImage =
        productImageUrls.length > 0
          ? productImageUrls[Math.floor(Math.random() * productImageUrls.length)]
          : undefined;

      const newImageUrl = await generatePostImage(
        post.product?.name || "product",
        post.product?.description || "",
        post.category as PostCategory,
        brand.tone,
        referenceImage,
        instructions
      );

      if (newImageUrl) updateData.imageUrl = newImageUrl;
    }

    const needsCaption = mode === "caption" || mode === "both";
    const needsImage = mode === "image" || mode === "both";

    if (needsCaption && !updateData.caption) {
      return c.json(
        { error: { message: "Caption generation failed. Try again or add instructions.", code: "AI_ERROR" } },
        500
      );
    }
    if (needsImage && !updateData.imageUrl) {
      return c.json(
        {
          error: {
            message: "Image generation failed. Check your product photo and try again with specific instructions.",
            code: "AI_ERROR",
          },
        },
        500
      );
    }
    if (Object.keys(updateData).length === 0) {
      return c.json(
        { error: { message: "Nothing was regenerated. Please try again.", code: "AI_ERROR" } },
        500
      );
    }

    const updated = await prisma.post.update({
      where: { id: post.id },
      data: updateData,
      include: { product: { include: { images: true } } },
    });

    return c.json({ data: updated });
  } catch (error) {
    console.error("Rewrite error:", error);
    return c.json({ error: { message: "Failed to regenerate post", code: "AI_ERROR" } }, 500);
  }
});

posts.delete("/:postId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const post = await prisma.post.findFirst({
    where: {
      id: c.req.param("postId"),
      plan: { brand: { userId: user.id } },
    },
  });
  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  if (post.status === "scheduled" || post.status === "published") {
    return c.json(
      {
        error: {
          message: "Remove from queue before discarding",
          code: "POST_IN_USE",
        },
      },
      400
    );
  }

  await prisma.post.delete({ where: { id: post.id } });

  return c.json({ data: { success: true } });
});

export default posts;
