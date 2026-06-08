import { writeFileSync, mkdirSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { env } from "../env.js";

const UPLOAD_DIR = join(import.meta.dir, "../../../public/uploads");

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });
}

function endpointBase(): string {
  return env.AZURE_OPENAI_ENDPOINT!.replace(/\/$/, "");
}

function isV1Endpoint(): boolean {
  return endpointBase().endsWith("/openai/v1");
}

function azureApiKey(): string {
  return env.AZURE_OPENAI_API_KEY!;
}

export function isAzureOpenAIAvailable(): boolean {
  return !!(
    env.AZURE_OPENAI_ENDPOINT &&
    env.AZURE_OPENAI_API_KEY &&
    (env.AZURE_OPENAI_MODEL || env.AZURE_OPENAI_DEPLOYMENT_NAME)
  );
}

export function isAzureImageAvailable(): boolean {
  return isAzureOpenAIAvailable() && !!env.AZURE_OPENAI_IMAGE_MODEL;
}

function chatModel(): string {
  return env.AZURE_OPENAI_DEPLOYMENT_NAME || env.AZURE_OPENAI_MODEL || "gpt-4.1-mini";
}

function imageModel(): string {
  return env.AZURE_OPENAI_IMAGE_MODEL || "gpt-image-1.5";
}

function chatUrl(): string {
  const base = endpointBase();
  if (isV1Endpoint()) return `${base}/chat/completions`;
  return `${base}/openai/deployments/${chatModel()}/chat/completions?api-version=${env.AZURE_OPENAI_API_VERSION}`;
}

function imageGenerationsUrl(): string {
  const base = endpointBase();
  if (isV1Endpoint()) return `${base}/images/generations`;
  return `${base}/openai/deployments/${imageModel()}/images/generations?api-version=${env.AZURE_OPENAI_API_VERSION}`;
}

function imageEditsUrl(): string {
  const base = endpointBase();
  if (isV1Endpoint()) return `${base}/images/edits`;
  return `${base}/openai/deployments/${imageModel()}/images/edits?api-version=${env.AZURE_OPENAI_API_VERSION}`;
}

export async function azureChat(messages: ChatMessage[]): Promise<string> {
  if (!isAzureOpenAIAvailable()) {
    throw new Error("Azure OpenAI not configured");
  }

  const body = isV1Endpoint()
    ? { model: chatModel(), messages, max_tokens: 1200, temperature: 0.85 }
    : { messages, max_tokens: 1200, temperature: 0.85 };

  const res = await fetch(chatUrl(), {
    method: "POST",
    headers: {
      "api-key": azureApiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("Azure chat error:", res.status, errText.slice(0, 400));
    throw new Error(`Azure chat error: ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Azure chat returned empty response");
  return text;
}

function saveImageBuffer(buffer: Buffer, ext = "png"): string {
  ensureUploadDir();
  const filename = `gen-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  writeFileSync(join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

async function parseImageResponse(res: Response): Promise<string | null> {
  if (!res.ok) {
    const errText = await res.text();
    console.error("Azure image error:", res.status, errText.slice(0, 400));
    return null;
  }

  const data = (await res.json()) as {
    data?: { b64_json?: string; url?: string }[];
  };

  const item = data.data?.[0];
  if (item?.b64_json) return saveImageBuffer(Buffer.from(item.b64_json, "base64"));

  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) return null;
    return saveImageBuffer(Buffer.from(await imgRes.arrayBuffer()));
  }

  return null;
}

export async function azureGenerateImage(prompt: string): Promise<string | null> {
  if (!isAzureImageAvailable()) {
    console.warn("Azure image model not configured");
    return null;
  }

  const body = isV1Endpoint()
    ? { model: imageModel(), prompt, size: "1024x1024", n: 1, quality: "high" }
    : { prompt, size: "1024x1024", n: 1, quality: "high" };

  const res = await fetch(imageGenerationsUrl(), {
    method: "POST",
    headers: {
      "api-key": azureApiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const url = await parseImageResponse(res);
  if (url) console.log(`Generated image (Azure ${imageModel()}, text): ${url}`);
  return url;
}

export async function azureEditImage(
  prompt: string,
  imagePath: string,
  mimeType: string
): Promise<string | null> {
  if (!isAzureImageAvailable()) {
    console.warn("Azure image model not configured");
    return null;
  }

  if (!existsSync(imagePath)) {
    console.warn("Reference image not found:", imagePath);
    return null;
  }

  const imageBuffer = readFileSync(imagePath);
  const ext = mimeType.includes("jpeg") ? "jpg" : mimeType.includes("webp") ? "webp" : "png";
  const form = new FormData();
  form.append("model", imageModel());
  form.append("prompt", prompt);
  form.append("image", new Blob([imageBuffer], { type: mimeType }), `product.${ext}`);
  form.append("size", "1024x1024");

  const res = await fetch(imageEditsUrl(), {
    method: "POST",
    headers: { "api-key": azureApiKey() },
    body: form,
  });

  const url = await parseImageResponse(res);
  if (url) console.log(`Generated image (Azure ${imageModel()}, product ref): ${url}`);
  return url;
}
