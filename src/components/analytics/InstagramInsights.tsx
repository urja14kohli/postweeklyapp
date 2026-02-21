import {
  Users,
  Eye,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  ExternalLink,
  Instagram,
  UserPlus,
  BarChart3,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { IgInsightsData } from "@/hooks/useInstagramConnection";
import { format } from "date-fns";

interface Props {
  data: IgInsightsData;
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function InstagramInsights({ data }: Props) {
  if (!data.connected || !data.account) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
            <Instagram className="h-5 w-5 text-pink-400" />
          </div>
          <div>
            <p className="font-semibold">Instagram Analytics</p>
            <p className="text-sm text-muted-foreground">
              Connect Instagram to see your post analytics here
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { account, recentMedia, accountInsights } = data;

  return (
    <div className="space-y-4">
      {/* Account overview */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <Instagram className="h-5 w-5 text-pink-400" />
            </div>
            <div>
              <p className="font-semibold">@{account.username}</p>
              <p className="text-xs text-muted-foreground">Instagram Analytics</p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-secondary/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              <span className="text-[10px] uppercase tracking-wider">Followers</span>
            </div>
            <p className="mt-1 text-xl font-bold">{formatNum(account.followers)}</p>
          </div>
          <div className="rounded-lg bg-secondary/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <BarChart3 className="h-3.5 w-3.5" />
              <span className="text-[10px] uppercase tracking-wider">Posts</span>
            </div>
            <p className="mt-1 text-xl font-bold">{formatNum(account.posts)}</p>
          </div>
          <div className="rounded-lg bg-secondary/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <UserPlus className="h-3.5 w-3.5" />
              <span className="text-[10px] uppercase tracking-wider">Following</span>
            </div>
            <p className="mt-1 text-xl font-bold">{formatNum(account.following)}</p>
          </div>
        </div>

        {accountInsights && (
          <>
            <Separator className="my-4" />
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Last 7 days
              </p>
              <div className="grid grid-cols-3 gap-4">
                {accountInsights.impressions != null && (
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-bold">
                        {formatNum(accountInsights.impressions)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Impressions</p>
                    </div>
                  </div>
                )}
                {accountInsights.reach != null && (
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-bold">
                        {formatNum(accountInsights.reach)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Reach</p>
                    </div>
                  </div>
                )}
                {accountInsights.profile_views != null && (
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-bold">
                        {formatNum(accountInsights.profile_views)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Profile views</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recent posts performance */}
      {recentMedia.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="mb-4 text-sm font-semibold">Recent Post Performance</p>
          <div className="space-y-3">
            {recentMedia.map((post) => (
              <a
                key={post.id}
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-secondary/50"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-secondary">
                  {(post.media_url || post.thumbnail_url) && (
                    <img
                      src={post.thumbnail_url || post.media_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-foreground">
                    {post.caption?.slice(0, 60) || "No caption"}
                    {(post.caption?.length || 0) > 60 ? "..." : ""}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {format(new Date(post.timestamp), "MMM d, yyyy")}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    {post.like_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="h-3 w-3" />
                    {post.comments_count}
                  </span>
                  {post.insights?.reach != null && (
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {formatNum(post.insights.reach)}
                    </span>
                  )}
                  {post.insights?.saved != null && (
                    <span className="flex items-center gap-1">
                      <Bookmark className="h-3 w-3" />
                      {post.insights.saved}
                    </span>
                  )}
                  <ExternalLink className="h-3 w-3" />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
