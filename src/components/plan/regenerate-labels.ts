import { RefreshCw, ImageIcon, Type } from "lucide-react";
import type { RegenerateMode } from "@/hooks/use-brand-data";

export const REGENERATE_LABELS: Record<
  RegenerateMode,
  { title: string; placeholder: string; icon: typeof Type }
> = {
  caption: {
    title: "New caption",
    placeholder: "Shorter, more playful. Mention the 7-fragrance set…",
    icon: Type,
  },
  image: {
    title: "New image",
    placeholder: "Dark moody background, gold accents, close-up…",
    icon: ImageIcon,
  },
  both: {
    title: "Recreate both",
    placeholder: "Warmer lifestyle shot. Caption about gifting…",
    icon: RefreshCw,
  },
};

export const REGENERATE_MODES: RegenerateMode[] = ["caption", "image", "both"];
