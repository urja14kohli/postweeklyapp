import { env } from "../env.js";
import { getPostImageFile } from "./post-image.js";

export function getPublicBaseUrl(): string | undefined {
  if (env.PUBLIC_BASE_URL) return env.PUBLIC_BASE_URL.replace(/\/$/, "");
  if (!env.INSTAGRAM_REDIRECT_URI) return undefined;
  try {
    return new URL(env.INSTAGRAM_REDIRECT_URI).origin;
  } catch {
    return undefined;
  }
}

export function toAbsoluteAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const clean = path.split("?")[0].split("#")[0];
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    if (isLocalUrl(clean)) return null;
    return clean;
  }
  const base = getPublicBaseUrl();
  if (!base || isLocalUrl(base)) return null;
  return `${base}${clean.startsWith("/") ? clean : `/${clean}`}`;
}

function isLocalUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
  } catch {
    return false;
  }
}

/** Stable public URL for Instagram to fetch — served with correct Content-Type headers. */
export function getPublishImageUrl(postId: string): string | null {
  const base = getPublicBaseUrl();
  if (!base || isLocalUrl(base)) return null;
  return `${base}/api/posts/${postId}/image`;
}

export async function verifyPublishImageUrl(
  url: string,
  localImageUrl?: string | null
): Promise<{ ok: true } | { ok: false; message: string }> {
  const localFile = localImageUrl ? getPostImageFile(localImageUrl) : null;
  if (localImageUrl && !localFile) {
    return { ok: false, message: "Post image file is missing on the server." };
  }

  try {
    const res = await fetch(url, { method: "GET", redirect: "follow" });
    if (!res.ok) {
      return {
        ok: false,
        message: `Post image is not publicly reachable (HTTP ${res.status}). Set PUBLIC_BASE_URL to your HTTPS tunnel URL.`,
      };
    }
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return {
        ok: false,
        message:
          "Post image URL did not return a photo. Instagram needs a public JPEG or PNG — check PUBLIC_BASE_URL and your tunnel.",
      };
    }
    return { ok: true };
  } catch {
    if (localFile) return { ok: true };
    return {
      ok: false,
      message:
        "Could not reach the post image from this server. Keep your HTTPS tunnel running and set PUBLIC_BASE_URL.",
    };
  }
}
