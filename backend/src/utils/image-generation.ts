import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import type { PostCategory } from "../types.js";
import { azureEditImage, azureGenerateImage, isAzureImageAvailable } from "./azure-openai.js";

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

function readImageMimeType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "image/png";
}

function buildPrompt(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  withReference: boolean,
  userInstructions?: string
): string {
  const base = `${CATEGORY_STYLE[category]}

Product name: "${productName}" — ${productDescription || "a premium product"}.
Brand tone: ${brandTone}.`;

  const instructionBlock = userInstructions?.trim()
    ? `\n\nUSER INSTRUCTIONS (follow carefully):\n${userInstructions.trim()}`
    : "";

  if (withReference) {
    return `${base}

CRITICAL: The product in the generated image MUST be the EXACT same product shown in the reference photo — same packaging, same colors, same logo, same shape. Do NOT change the product itself. Only change the background, setting, lighting, and styling around it. Create a square format Instagram marketing photo. No text overlays.${instructionBlock}`;
  }

  return `${base} Square format Instagram post, photorealistic, no text overlays.${instructionBlock}`;
}

export async function generatePostImage(
  productName: string,
  productDescription: string,
  category: PostCategory,
  brandTone: string,
  productImageUrl?: string,
  userInstructions?: string
): Promise<string | null> {
  ensureUploadDir();

  if (!isAzureImageAvailable()) {
    console.warn("Azure image generation not configured — skipping image");
    return null;
  }

  if (productImageUrl) {
    const filePath = resolveImagePath(productImageUrl);
    const mimeType = readImageMimeType(filePath);
    const prompt = buildPrompt(productName, productDescription, category, brandTone, true, userInstructions);
    const result = await azureEditImage(prompt, filePath, mimeType);
    if (result) return result;
  }

  const prompt = buildPrompt(productName, productDescription, category, brandTone, false, userInstructions);
  return azureGenerateImage(prompt);
}

export function saveUploadedFile(buffer: Buffer, filename: string): string {
  ensureUploadDir();
  const ext = filename.split(".").pop() || "jpg";
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const filePath = join(UPLOAD_DIR, uniqueName);
  writeFileSync(filePath, buffer);
  return `/uploads/${uniqueName}`;
}
