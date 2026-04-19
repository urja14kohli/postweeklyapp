import { env } from "../env.js";
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import type { PostCategory } from "../types.js";

const UPLOAD_DIR = join(import.meta.dir, "../../../public/uploads");

function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

const CATEGORY_STYLE: Record<PostCategory, string> = {
  product:
    "Place this exact product in a professional studio setting with clean neutral background, soft diffused studio lighting, and elegant minimal styling. High-end commercial product photography for Instagram. Keep the product exactly as it is — same shape, colors, branding, logo.",
  lifestyle:
    "Place this exact product in a warm, aspirational lifestyle setting — on a beautiful table, beside a coffee cup or candle, with soft golden hour light coming through a window. Natural, aesthetic, Instagram-worthy. Keep the product exactly as it is — same shape, colors, branding, logo.",
  feature:
    "Show this exact product from an interesting close-up angle that highlights its craftsmanship and details. Use dramatic, moody lighting with shallow depth of field. Premium quality editorial feel. Keep the product exactly as it is — same shape, colors, branding, logo.",
  social_proof:
    "Create a cozy, authentic flat-lay scene with this exact product as the hero. Surround it with complementary lifestyle items (flowers, fabric, small accessories). Warm inviting tones, top-down view. Keep the product exactly as it is — same shape, colors, branding, logo.",
  brand_story:
    "Place this exact product in a behind-the-scenes artisan setting with raw ingredients, natural materials, and craft tools around it. Warm muted earth tones, storytelling composition that suggests heritage and quality. Keep the product exactly as it is — same shape, colors, branding, logo.",
  offer:
    "Create a bold, eye-catching promotional composition with this exact product as the centerpiece. Use vibrant, high-contrast lighting with a clean background that draws attention. Add subtle sale/offer energy through dynamic angles and premium styling. Keep the product exactly as it is — same shape, colors, branding, logo.",
};

function resolveImagePath(imageUrl: string): string {
  if (imageUrl.startsWith("/uploads/")) {
    return join(UPLOAD_DIR, imageUrl.replace("/uploads/", ""));
  }
  return join(UPLOAD_DIR, "..", imageUrl);
}

function readImageAsBase64(filePath: string): { data: string; mimeType: string } | null {
  try {
    if (!existsSync(filePath)) return null;
    const buffer = readFileSync(filePath);
    const ext = filePath.split(".").pop()?.toLowerCase() || "png";
    const mimeType =
      ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "webp"
          ? "image/webp"
          : "image/png";
    return { data: buffer.toString("base64"), mimeType };
  } catch {
    return null;
  }
}

export async function generatePostImage(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  productImageUrl?: string
): Promise<string | null> {
  ensureUploadDir();

  if (productImageUrl) {
    const result = await generateWithProductReference(
      productName,
      productDescription,
      category,
      brandTone,
      productImageUrl
    );
    if (result) return result;
  }

  return generateFromText(productName, productDescription, category, brandTone);
}

async function generateWithProductReference(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  productImageUrl: string
): Promise<string | null> {
  try {
    const filePath = resolveImagePath(productImageUrl);
    const imageData = readImageAsBase64(filePath);
    if (!imageData) {
      console.warn("Could not read product image:", filePath);
      return null;
    }

    const prompt = `${CATEGORY_STYLE[category]}

Product name: "${productName}" — ${productDescription || "a premium product"}.
Brand tone: ${brandTone}.

CRITICAL: The product in the generated image MUST be the EXACT same product shown in the reference photo — same packaging, same colors, same logo, same shape. Do NOT change the product itself. Only change the background, setting, lighting, and styling around it. Create a square format Instagram marketing photo. No text overlays.`;

    const result = await callNanoBanana(prompt, imageData);
    if (result) {
      console.log(`Generated image (Nano Banana Pro, product ref): ${result}`);
      return result;
    }

    return null;
  } catch (error) {
    console.error("Product reference image generation error:", error);
    return null;
  }
}

async function callNanoBanana(
  prompt: string,
  referenceImage?: { data: string; mimeType: string }
): Promise<string | null> {
  try {
    const parts: any[] = [];

    if (referenceImage) {
      parts.push({
        inlineData: {
          mimeType: referenceImage.mimeType,
          data: referenceImage.data,
        },
      });
    }

    parts.push({ text: prompt });

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent?key=${env.GOOGLE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
            temperature: 0.8,
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error("Nano Banana Pro error:", res.status, errText.slice(0, 300));
      return null;
    }

    const data = await res.json() as any;

    for (const candidate of data.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData?.data) {
          const mimeType = part.inlineData.mimeType || "image/png";
          const ext = mimeType.includes("jpeg") ? "jpg" : "png";
          const filename = `gen-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

          const buffer = Buffer.from(part.inlineData.data, "base64");
          writeFileSync(join(UPLOAD_DIR, filename), buffer);

          return `/uploads/${filename}`;
        }
      }
    }

    console.warn("Nano Banana Pro returned no image data");
    return null;
  } catch (error) {
    console.error("Nano Banana Pro error:", error);
    return null;
  }
}

async function generateFromText(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string
): Promise<string | null> {
  const prompt = `${CATEGORY_STYLE[category]}. Product: "${productName}" — ${productDescription || "a premium product"}. Brand tone: ${brandTone}. Square format Instagram post, photorealistic, no text overlays.`;

  const result = await callNanoBanana(prompt);
  if (result) {
    console.log(`Generated image (Nano Banana Pro, text-only): ${result}`);
    return result;
  }
  return null;
}

export function saveUploadedFile(buffer: Buffer, filename: string): string {
  ensureUploadDir();
  const ext = filename.split(".").pop() || "jpg";
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const filePath = join(UPLOAD_DIR, uniqueName);
  writeFileSync(filePath, buffer);
  return `/uploads/${uniqueName}`;
}
