import { useSocialStatus } from "@/hooks/useInstagramConnection";

export function useIgPreviewIdentity(brandId: string | undefined, brandName: string, brandInitial: string) {
  const { data: socialStatus } = useSocialStatus(brandId);
  const ig = socialStatus?.instagram;
  const connected = ig?.connected && !!ig.username;

  return {
    profilePictureUrl: ig?.profilePictureUrl ?? null,
    igUsername: ig?.username ?? null,
    headerName: connected ? ig!.username! : brandName,
    captionHandle: connected ? ig!.username! : brandName.toLowerCase().replace(/\s+/g, ""),
  };
}
