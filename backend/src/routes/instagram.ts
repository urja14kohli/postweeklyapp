import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { env } from "../env.js";

const instagram = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

instagram.get("/auth-url/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  if (!env.INSTAGRAM_APP_ID || !env.INSTAGRAM_REDIRECT_URI) {
    return c.json({ error: { message: "Instagram not configured", code: "NOT_CONFIGURED" } }, 400);
  }

  const brandId = c.req.param("brandId");
  const state = Buffer.from(JSON.stringify({ brandId, userId: user.id })).toString("base64");

  const scopes = [
    "instagram_basic",
    "instagram_content_publish",
    "instagram_manage_comments",
    "instagram_manage_insights",
    "pages_show_list",
    "pages_read_engagement",
  ].join(",");

  const url =
    `https://www.facebook.com/v21.0/dialog/oauth` +
    `?client_id=${env.INSTAGRAM_APP_ID}` +
    `&redirect_uri=${encodeURIComponent(env.INSTAGRAM_REDIRECT_URI)}` +
    `&scope=${scopes}` +
    `&response_type=code` +
    `&state=${state}`;

  return c.json({ data: { url } });
});

instagram.get("/callback", async (c) => {
  const code = c.req.query("code");
  const stateParam = c.req.query("state");

  if (!code || !stateParam) {
    return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=missing_params");
  }

  try {
    const state = JSON.parse(Buffer.from(stateParam, "base64").toString());

    const tokenRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token` +
        `?client_id=${env.INSTAGRAM_APP_ID}` +
        `&client_secret=${env.INSTAGRAM_APP_SECRET}` +
        `&redirect_uri=${encodeURIComponent(env.INSTAGRAM_REDIRECT_URI!)}` +
        `&code=${code}`
    );
    const tokenData = (await tokenRes.json()) as any;

    if (!tokenData.access_token) {
      console.error("Token exchange failed:", tokenData);
      return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=token_failed");
    }

    const longLivedRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token` +
        `?grant_type=fb_exchange_token` +
        `&client_id=${env.INSTAGRAM_APP_ID}` +
        `&client_secret=${env.INSTAGRAM_APP_SECRET}` +
        `&fb_exchange_token=${tokenData.access_token}`
    );
    const longLivedData = (await longLivedRes.json()) as any;
    const userToken = longLivedData.access_token || tokenData.access_token;

    const meRes = await fetch(
      `https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${userToken}`
    );
    const meData = (await meRes.json()) as any;

    const pagesRes = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,profile_picture_url}&access_token=${userToken}`
    );
    const pagesData = (await pagesRes.json()) as any;
    const pages = pagesData.data || [];

    let igUserId: string | null = null;
    let igUsername: string | null = null;
    let fbPageId: string | null = null;
    let fbPageToken: string | null = null;

    for (const page of pages) {
      if (page.instagram_business_account) {
        igUserId = page.instagram_business_account.id;
        igUsername = page.instagram_business_account.username || null;
        fbPageId = page.id;
        fbPageToken = page.access_token;
        break;
      }
    }

    if (igUserId) {
      await prisma.instagramConnection.upsert({
        where: { brandId: state.brandId },
        update: {
          accessToken: userToken,
          igUserId,
          username: igUsername,
          fbPageId,
          fbPageToken,
          fbUserId: meData.id,
        },
        create: {
          accessToken: userToken,
          igUserId,
          username: igUsername,
          fbPageId,
          fbPageToken,
          fbUserId: meData.id,
          brandId: state.brandId,
        },
      });
    }

    if (pages.length > 0) {
      const firstPage = pages[0];
      await prisma.facebookConnection.upsert({
        where: { brandId: state.brandId },
        update: {
          userAccessToken: userToken,
          fbUserId: meData.id,
          fbUserName: meData.name,
          pageId: firstPage.id,
          pageName: firstPage.name,
          pageAccessToken: firstPage.access_token,
        },
        create: {
          userAccessToken: userToken,
          fbUserId: meData.id,
          fbUserName: meData.name,
          pageId: firstPage.id,
          pageName: firstPage.name,
          pageAccessToken: firstPage.access_token,
          brandId: state.brandId,
        },
      });
    }

    return c.redirect("http://localhost:8000/dashboard?instagram=connected");
  } catch (error) {
    console.error("Instagram callback error:", error);
    return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=exception");
  }
});

instagram.get("/status/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const igConn = await prisma.instagramConnection.findFirst({
    where: { brandId: c.req.param("brandId"), brand: { userId: user.id } },
  });

  const fbConn = await prisma.facebookConnection.findFirst({
    where: { brandId: c.req.param("brandId"), brand: { userId: user.id } },
  });

  return c.json({
    data: {
      instagram: {
        connected: !!igConn,
        username: igConn?.username || null,
      },
      facebook: {
        connected: !!fbConn,
        pageName: fbConn?.pageName || null,
        userName: fbConn?.fbUserName || null,
      },
    },
  });
});

instagram.delete("/disconnect/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brandId = c.req.param("brandId");

  await prisma.instagramConnection.deleteMany({
    where: { brandId, brand: { userId: user.id } },
  });
  await prisma.facebookConnection.deleteMany({
    where: { brandId, brand: { userId: user.id } },
  });

  return c.json({ data: { success: true } });
});

instagram.post("/publish/:postId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const post = await prisma.post.findFirst({
    where: {
      id: c.req.param("postId"),
      batch: { brand: { userId: user.id } },
    },
    include: { batch: { include: { brand: { include: { instagramConnection: true } } } } },
  });

  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  const igConn = post.batch.brand.instagramConnection;
  if (!igConn || !igConn.fbPageToken) {
    return c.json({ error: { message: "Instagram not connected", code: "NOT_CONNECTED" } }, 400);
  }

  try {
    const containerRes = await fetch(
      `https://graph.facebook.com/v21.0/${igConn.igUserId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: post.imageUrl,
          caption: post.caption,
          access_token: igConn.fbPageToken,
        }),
      }
    );
    const containerData = (await containerRes.json()) as any;

    if (!containerData.id) {
      console.error("Container creation failed:", containerData);
      return c.json({ error: { message: "Failed to create media container", code: "IG_ERROR" } }, 500);
    }

    const publishRes = await fetch(
      `https://graph.facebook.com/v21.0/${igConn.igUserId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: containerData.id,
          access_token: igConn.fbPageToken,
        }),
      }
    );
    const publishData = (await publishRes.json()) as any;

    if (!publishData.id) {
      console.error("Publish failed:", publishData);
      return c.json({ error: { message: "Failed to publish post", code: "IG_ERROR" } }, 500);
    }

    await prisma.post.update({
      where: { id: post.id },
      data: { status: "published" },
    });

    return c.json({ data: { igMediaId: publishData.id } });
  } catch (error) {
    console.error("Instagram publish error:", error);
    return c.json({ error: { message: "Publishing failed", code: "PUBLISH_ERROR" } }, 500);
  }
});

instagram.get("/insights/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const igConn = await prisma.instagramConnection.findFirst({
    where: { brandId: c.req.param("brandId"), brand: { userId: user.id } },
  });

  if (!igConn || !igConn.fbPageToken) {
    return c.json({
      data: {
        connected: false,
        account: null,
        recentMedia: [],
        accountInsights: null,
      },
    });
  }

  try {
    const profileRes = await fetch(
      `https://graph.facebook.com/v21.0/${igConn.igUserId}?fields=username,name,profile_picture_url,followers_count,follows_count,media_count&access_token=${igConn.fbPageToken}`
    );
    const profile = (await profileRes.json()) as any;

    const mediaRes = await fetch(
      `https://graph.facebook.com/v21.0/${igConn.igUserId}/media?fields=id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count,permalink&limit=12&access_token=${igConn.fbPageToken}`
    );
    const mediaData = (await mediaRes.json()) as any;
    const media = mediaData.data || [];

    const mediaWithInsights = await Promise.all(
      media.slice(0, 6).map(async (m: any) => {
        try {
          const insightsRes = await fetch(
            `https://graph.facebook.com/v21.0/${m.id}/insights?metric=impressions,reach,saved,shares&access_token=${igConn.fbPageToken}`
          );
          const insightsData = (await insightsRes.json()) as any;
          const metrics: Record<string, number> = {};
          (insightsData.data || []).forEach((d: any) => {
            metrics[d.name] = d.values?.[0]?.value || 0;
          });
          return { ...m, insights: metrics };
        } catch {
          return { ...m, insights: {} };
        }
      })
    );

    let accountInsights: Record<string, number> | null = null;
    try {
      const acctRes = await fetch(
        `https://graph.facebook.com/v21.0/${igConn.igUserId}/insights?metric=impressions,reach,profile_views&period=day&since=${Math.floor(Date.now() / 1000) - 7 * 86400}&until=${Math.floor(Date.now() / 1000)}&access_token=${igConn.fbPageToken}`
      );
      const acctData = (await acctRes.json()) as any;
      if (acctData.data) {
        accountInsights = {};
        acctData.data.forEach((d: any) => {
          const total = (d.values || []).reduce(
            (sum: number, v: any) => sum + (v.value || 0),
            0
          );
          accountInsights![d.name] = total;
        });
      }
    } catch {
      accountInsights = null;
    }

    return c.json({
      data: {
        connected: true,
        account: {
          username: profile.username,
          name: profile.name,
          profilePic: profile.profile_picture_url,
          followers: profile.followers_count || 0,
          following: profile.follows_count || 0,
          posts: profile.media_count || 0,
        },
        recentMedia: mediaWithInsights,
        accountInsights,
      },
    });
  } catch (error) {
    console.error("Instagram insights error:", error);
    return c.json({
      data: {
        connected: true,
        account: { username: igConn.username },
        recentMedia: [],
        accountInsights: null,
        error: "Failed to fetch insights",
      },
    });
  }
});

export default instagram;
