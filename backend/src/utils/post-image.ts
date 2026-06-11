import { existsSync } from "fs";
import { join } from "path";

const UPLOAD_DIR = join(import.meta.dir, "../../../public/uploads");

export function resolvePostImagePath(imageUrl: string): string | null {
  if (!imageUrl) return null;
  const path = imageUrl.split("?")[0].split("#")[0];
  if (path.startsWith("/uploads/")) {
    return join(UPLOAD_DIR, path.slice("/uploads/".length));
  }
  if (path.startsWith("uploads/")) {
    return join(UPLOAD_DIR, path.slice("uploads/".length));
  }
  return null;
}

export function getPostImageMimeType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "image/png";
}

export function getPostImageFile(imageUrl: string): { filePath: string; mime: string } | null {
  const filePath = resolvePostImagePath(imageUrl);
  if (!filePath || !existsSync(filePath)) return null;
  return { filePath, mime: getPostImageMimeType(filePath) };
}
