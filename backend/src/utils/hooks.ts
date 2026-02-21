import { readFileSync } from "fs";
import { join } from "path";

let hooksCache: string[] | null = null;

export function loadHooks(): string[] {
  if (hooksCache) return hooksCache;

  try {
    const csvPath = join(import.meta.dir, "../../../src/hooks/first_50_hooks.csv");
    const raw = readFileSync(csvPath, "utf-8");
    const lines = raw.split("\n").filter((l) => l.trim());
    hooksCache = lines.slice(1).map((l) => l.replace(/^"|"$/g, "").trim());
    return hooksCache;
  } catch {
    console.warn("Could not load hooks CSV, using defaults");
    hooksCache = [
      "Here's exactly how to get (result) with (product)",
      "This is what (product) looks like before and after",
      "5 ways (product) will transform your routine",
      "I tried (product) for a week. Here's what happened.",
      "Why everyone is switching to (product)",
    ];
    return hooksCache;
  }
}

export function getRandomHooks(count: number): string[] {
  const hooks = loadHooks();
  const shuffled = [...hooks].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
