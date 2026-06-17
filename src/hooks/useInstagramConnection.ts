import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Plan, Post } from "@/hooks/use-brand-data";
import { toast } from "sonner";
import { useNotifications } from "@/contexts/NotificationContext";

interface SocialStatus {
  instagram: {
    connected: boolean;
    username: string | null;
    profilePictureUrl: string | null;
    displayName: string | null;
  };
  facebook: {
    connected: boolean;
    pageName: string | null;
    userName: string | null;
  };
}

export function useSocialStatus(brandId: string | undefined) {
  return useQuery({
    queryKey: ["social", "status", brandId],
    queryFn: () => api.get<SocialStatus>(`/api/instagram/status/${brandId}`),
    enabled: !!brandId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useConnectInstagram(brandId: string | undefined) {
  return useMutation({
    mutationFn: async () => {
      const { url } = await api.get<{ url: string }>(`/api/instagram/auth-url/${brandId}`);
      window.location.href = url;
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

interface IgMediaInsight {
  id: string;
  caption?: string;
  media_type: string;
  media_url?: string;
  thumbnail_url?: string;
  timestamp: string;
  like_count: number;
  comments_count: number;
  permalink: string;
  insights: Record<string, number>;
}

interface IgAccount {
  username: string;
  name?: string;
  profilePic?: string;
  followers: number;
  following: number;
  posts: number;
}

export interface IgInsightsData {
  connected: boolean;
  account: IgAccount | null;
  recentMedia: IgMediaInsight[];
  accountInsights: Record<string, number> | null;
  error?: string;
}

export function useInstagramInsights(brandId: string | undefined) {
  return useQuery({
    queryKey: ["instagram", "insights", brandId],
    queryFn: () => api.get<IgInsightsData>(`/api/instagram/insights/${brandId}`),
    enabled: !!brandId,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePublishPost() {
  const qc = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: (postId: string) =>
      api.post<{ igMediaId: string; instagramPermalink: string | null }>(
        `/api/instagram/publish/${postId}`
      ),
    onSuccess: (data, postId) => {
      const patchPost = (post: Post): Post =>
        post.id === postId
          ? {
              ...post,
              status: "published",
              instagramPermalink: data.instagramPermalink,
              publishedAt: new Date().toISOString(),
            }
          : post;

      qc.setQueriesData<Plan[]>({ queryKey: ["plans"] }, (old) =>
        old?.map((plan) => ({
          ...plan,
          posts: plan.posts.map(patchPost),
        }))
      );
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success(
        data.instagramPermalink ? "Posted — tap View on Instagram" : "Posted to Instagram"
      );
      addNotification({
        title: "Post Published successfully",
        message: data.instagramPermalink ? "Your post is live on Instagram." : "Your post has been sent to Instagram.",
      });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to post"),
  });
}

export function useDisconnectSocial(brandId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete(`/api/instagram/disconnect/${brandId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social"] });
      toast.success("Accounts disconnected");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
