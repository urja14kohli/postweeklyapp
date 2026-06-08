import { env } from "../env.js";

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
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = getPublicBaseUrl();
  if (!base) return null;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
