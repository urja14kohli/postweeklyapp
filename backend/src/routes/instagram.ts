import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { env } from "../env.js";
import { sanitizeCaption } from "../utils/caption.js";
import { getPublishImageUrl, verifyPublishImageUrl } from "../utils/public-url.js";

const instagram = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

function getAccessToken(igConn: { accessToken: string; fbPageToken: string | null }) {
  return igConn.accessToken;
}

const IG_GRAPH = "https://graph.instagram.com/v21.0";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForIgContainer(
  containerId: string,
  token: string,
  maxWaitMs = 90_000
): Promise<{ ok: true } | { ok: false; message: string }> {
  const started = Date.now();

  while (Date.now() - started < maxWaitMs) {
    const res = await fetch(
      `${IG_GRAPH}/${containerId}?fields=status_code&access_token=${token}`
    );
    const data = (await res.json()) as {
      status_code?: string;
      error?: { message?: string };
    };

    if (data.error) {
      return { ok: false, message: data.error.message || "Failed to check media status" };
    }

    const status = data.status_code;
    if (status === "FINISHED" || status === "PUBLISHED") {
      // Instagram often needs a few seconds after FINISHED before publish works.
      await sleep(3000);
      return { ok: true };
    }
    if (status === "ERROR" || status === "EXPIRED") {
      return {
        ok: false,
        message: `Instagram could not process the image (${status}). Try regenerating the image.`,
      };
    }

    await sleep(2000);
  }

  return {
    ok: false,
    message: "Instagram is still processing the image — wait a moment and try Post now again.",
  };
}

async function publishIgContainer(
  igUserId: string,
  containerId: string,
  token: string
): Promise<{ id?: string; error?: { message?: string; error_user_msg?: string; error_subcode?: number } }> {
  const maxAttempts = 4;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const publishRes = await fetch(`${IG_GRAPH}/${igUserId}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: containerId,
        access_token: token,
      }),
    });
    const publishData = (await publishRes.json()) as {
      id?: string;
      error?: { message?: string; error_user_msg?: string; error_subcode?: number };
    };

    if (publishData.id) return publishData;

    const isNotReady = publishData.error?.error_subcode === 2207027;
    if (isNotReady && attempt < maxAttempts - 1) {
      await sleep(3000);
      continue;
    }

    return publishData;
  }

  return { error: { message: "Failed to publish post" } };
}

async function fetchIgProfile(accessToken: string) {
  const res = await fetch(
    `https://graph.instagram.com/me?fields=username,name,profile_picture_url&access_token=${accessToken}`
  );
  const data = (await res.json()) as {
    username?: string;
    name?: string;
    profile_picture_url?: string;
    error?: { message: string };
  };
  if (data.error || !data.username) return null;
  return {
    username: data.username,
    name: data.name || null,
    profilePictureUrl: data.profile_picture_url || null,
  };
}

// ── Auth URL (Instagram Login — direct IG OAuth) ──────────────────────

instagram.get("/auth-url/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  if (!env.INSTAGRAM_APP_ID || !env.INSTAGRAM_REDIRECT_URI) {
    return c.json({ error: { message: "Instagram not configured", code: "NOT_CONFIGURED" } }, 400);
  }

  const brandId = c.req.param("brandId");
  const state = Buffer.from(JSON.stringify({ brandId, userId: user.id })).toString("base64");

  const scopes = [
    "instagram_business_basic",
    "instagram_business_manage_messages",
    "instagram_business_manage_comments",
    "instagram_business_content_publish",
  ].join(",");

  const url =
    `https://www.instagram.com/oauth/authorize` +
    `?enable_fb_login=0` +
    `&force_authentication=1` +
    `&client_id=${env.INSTAGRAM_APP_ID}` +
    `&redirect_uri=${encodeURIComponent(env.INSTAGRAM_REDIRECT_URI)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${state}`;

  return c.json({ data: { url } });
});

// ── OAuth Callback (Instagram Login flow) ─────────────────────────────

instagram.get("/callback", async (c) => {
  const code = c.req.query("code");
  const stateParam = c.req.query("state");
  console.log("[IG Callback] Hit with code:", !!code, "state:", !!stateParam);

  if (!code || !stateParam) {
    const errorReason = c.req.query("error_reason") || "missing_params";
    return c.redirect(`http://localhost:8000/dashboard?instagram=error&reason=${errorReason}`);
  }

  try {
    const state = JSON.parse(Buffer.from(stateParam, "base64").toString());
    console.log("[IG Callback] State:", JSON.stringify(state));

    const cleanCode = code.replace(/#_$/, "");

    // Step 1: Exchange code for short-lived token (POST with form data)
    const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.INSTAGRAM_APP_ID!,
        client_secret: env.INSTAGRAM_APP_SECRET!,
        grant_type: "authorization_code",
        redirect_uri: env.INSTAGRAM_REDIRECT_URI!,
        code: cleanCode,
      }),
    });
    const tokenData = (await tokenRes.json()) as any;
    console.log("[IG Callback] Token exchange:", tokenData.access_token ? "GOT TOKEN" : JSON.stringify(tokenData));

    const shortToken = tokenData.access_token || tokenData.data?.[0]?.access_token;
    const igUserId = tokenData.user_id || tokenData.data?.[0]?.user_id;

    if (!shortToken) {
      console.error("[IG Callback] Token exchange failed:", tokenData);
      return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=token_failed");
    }

    // Step 2: Exchange for long-lived token (60 days)
    const longRes = await fetch(
      `https://graph.instagram.com/access_token` +
        `?grant_type=ig_exchange_token` +
        `&client_secret=${env.INSTAGRAM_APP_SECRET}` +
        `&access_token=${shortToken}`
    );
    const longData = (await longRes.json()) as any;
    const accessToken = longData.access_token || shortToken;
    console.log("[IG Callback] Long-lived token:", accessToken ? "OK" : "FAILED");

    // Step 3: Get user profile
    const meRes = await fetch(
      `https://graph.instagram.com/me?fields=user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count&access_token=${accessToken}`
    );
    const me = (await meRes.json()) as any;
    console.log("[IG Callback] Profile:", JSON.stringify({ id: me.user_id || me.id, username: me.username, type: me.account_type }));

    const finalUserId = String(me.user_id || me.id || igUserId);
    const username = me.username || null;
    const profilePictureUrl = me.profile_picture_url || null;

    if (!finalUserId) {
      console.error("[IG Callback] Could not determine user ID");
      return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=no_user_id");
    }

    // Step 4: Save Instagram connection
    await prisma.instagramConnection.upsert({
      where: { brandId: state.brandId },
      update: {
        accessToken,
        igUserId: finalUserId,
        username,
        profilePictureUrl,
        fbPageId: null,
        fbPageToken: accessToken,
        fbUserId: null,
      },
      create: {
        accessToken,
        igUserId: finalUserId,
        username,
        profilePictureUrl,
        fbPageId: null,
        fbPageToken: accessToken,
        fbUserId: null,
        brandId: state.brandId,
      },
    });
    console.log("[IG Callback] InstagramConnection saved for @" + username);

    return c.redirect("http://localhost:8000/dashboard?instagram=connected");
  } catch (error) {
    console.error("[IG Callback] Exception:", error);
    return c.redirect("http://localhost:8000/dashboard?instagram=error&reason=exception");
  }
});

// ── Connection Status ─────────────────────────────────────────────────

instagram.get("/status/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const igConn = await prisma.instagramConnection.findFirst({
    where: { brandId: c.req.param("brandId"), brand: { userId: user.id } },
  });

  let username = igConn?.username || null;
  let profilePictureUrl = igConn?.profilePictureUrl || null;
  let displayName = igConn?.username || null;

  if (igConn) {
    try {
      const live = await fetchIgProfile(getAccessToken(igConn));
      if (live) {
        username = live.username;
        profilePictureUrl = live.profilePictureUrl;
        displayName = live.name || live.username;

        const needsUpdate =
          live.username !== igConn.username ||
          live.profilePictureUrl !== igConn.profilePictureUrl;

        if (needsUpdate) {
          await prisma.instagramConnection.update({
            where: { id: igConn.id },
            data: {
              username: live.username,
              profilePictureUrl: live.profilePictureUrl,
            },
          });
        }
      }
    } catch (err) {
      console.warn("[IG Status] Could not refresh profile:", err);
    }
  }

  return c.json({
    data: {
      instagram: {
        connected: !!igConn,
        username,
        profilePictureUrl,
        displayName,
      },
      facebook: {
        connected: false,
        pageName: null,
        userName: null,
      },
    },
  });
});

// ── Disconnect ────────────────────────────────────────────────────────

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

// ── Publish to Instagram ──────────────────────────────────────────────

instagram.post("/publish/:postId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const post = await prisma.post.findFirst({
    where: {
      id: c.req.param("postId"),
      plan: { brand: { userId: user.id } },
    },
    include: { plan: { include: { brand: { include: { instagramConnection: true } } } } },
  });

  if (!post) return c.json({ error: { message: "Post not found", code: "NOT_FOUND" } }, 404);

  const igConn = post.plan.brand.instagramConnection;
  if (!igConn) {
    return c.json({ error: { message: "Instagram not connected", code: "NOT_CONNECTED" } }, 400);
  }

  const token = getAccessToken(igConn);

  if (!post.imageUrl) {
    return c.json(
      { error: { message: "This post has no image to publish.", code: "NO_IMAGE" } },
      400
    );
  }

  const imageUrl = getPublishImageUrl(post.id);
  if (!imageUrl) {
    return c.json(
      {
        error: {
          message:
            "Set PUBLIC_BASE_URL (or INSTAGRAM_REDIRECT_URI) to your public HTTPS tunnel URL so Instagram can fetch the post image.",
          code: "NO_PUBLIC_IMAGE_URL",
        },
      },
      400
    );
  }

  const verification = await verifyPublishImageUrl(imageUrl, post.imageUrl);
  if (!verification.ok) {
    return c.json({ error: { message: verification.message, code: "IMAGE_NOT_REACHABLE" } }, 400);
  }

  try {
    const containerRes = await fetch(
      `${IG_GRAPH}/${igConn.igUserId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imageUrl,
          media_type: "IMAGE",
          caption: sanitizeCaption(post.caption),
          access_token: token,
        }),
      }
    );
    const containerData = (await containerRes.json()) as any;

    if (!containerData.id) {
      console.error("Container creation failed:", containerData, "image_url:", imageUrl);
      const igErr = containerData.error;
      const igMsg =
        igErr?.error_user_msg ||
        igErr?.message ||
        "Failed to create media container";
      const hint =
        igErr?.error_subcode === 2207052
          ? " Instagram could not download the image — confirm PUBLIC_BASE_URL points to your HTTPS tunnel and the tunnel is running."
          : "";
      return c.json({ error: { message: `${igMsg}${hint}`, code: "IG_ERROR" } }, 500);
    }

    const containerId = containerData.id as string;
    const ready = await waitForIgContainer(containerId, token);
    if (!ready.ok) {
      return c.json({ error: { message: ready.message, code: "IG_NOT_READY" } }, 500);
    }

    const publishData = await publishIgContainer(igConn.igUserId, containerId, token);

    if (!publishData.id) {
      console.error("Publish failed:", publishData);
      const igMsg =
        publishData.error?.error_user_msg ||
        publishData.error?.message ||
        "Failed to publish post";
      return c.json({ error: { message: igMsg, code: "IG_ERROR" } }, 500);
    }

    const igMediaId = publishData.id as string;

    let instagramPermalink: string | null = null;
    let publishedAt = new Date();

    try {
      const mediaRes = await fetch(
        `https://graph.instagram.com/v21.0/${igMediaId}?fields=permalink,timestamp&access_token=${token}`
      );
      const mediaData = (await mediaRes.json()) as { permalink?: string; timestamp?: string };
      if (mediaData.permalink) instagramPermalink = mediaData.permalink;
      if (mediaData.timestamp) publishedAt = new Date(mediaData.timestamp);
    } catch (err) {
      console.warn("Could not fetch IG permalink:", err);
    }

    await prisma.post.update({
      where: { id: post.id },
      data: {
        status: "published",
        publishedAt,
        igMediaId,
        instagramPermalink,
      },
    });

    return c.json({ data: { igMediaId, instagramPermalink } });
  } catch (error) {
    console.error("Instagram publish error:", error);
    return c.json({ error: { message: "Publishing failed", code: "PUBLISH_ERROR" } }, 500);
  }
});

// ── Instagram Insights ────────────────────────────────────────────────

instagram.get("/insights/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const igConn = await prisma.instagramConnection.findFirst({
    where: { brandId: c.req.param("brandId"), brand: { userId: user.id } },
  });

  if (!igConn) {
    return c.json({
      data: {
        connected: false,
        account: null,
        recentMedia: [],
        accountInsights: null,
      },
    });
  }

  const token = getAccessToken(igConn);

  try {
    const profileRes = await fetch(
      `https://graph.instagram.com/me?fields=user_id,username,name,profile_picture_url,followers_count,follows_count,media_count&access_token=${token}`
    );
    const profile = (await profileRes.json()) as any;

    const mediaRes = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count,permalink&limit=12&access_token=${token}`
    );
    const mediaData = (await mediaRes.json()) as any;
    const media = mediaData.data || [];

    const mediaWithInsights = await Promise.all(
      media.slice(0, 6).map(async (m: any) => {
        try {
          const insightsRes = await fetch(
            `https://graph.instagram.com/${m.id}/insights?metric=impressions,reach,saved,shares&access_token=${token}`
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
        `https://graph.instagram.com/${igConn.igUserId}/insights?metric=impressions,reach,profile_views&period=day&since=${Math.floor(Date.now() / 1000) - 7 * 86400}&until=${Math.floor(Date.now() / 1000)}&access_token=${token}`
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
