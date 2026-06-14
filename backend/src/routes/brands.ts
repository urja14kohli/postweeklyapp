import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import {
  createBrandSchema,
  updateBrandSchema,
  ingestWebsiteSchema,
  parsePostingScheduleSchema,
  FREQUENCIES,
} from "../types.js";
import { generateText } from "../utils/llm.js";

const brands = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

// ─── Strip HTML tags and compress whitespace ──────────────────────────────────
function extractText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

brands.get("/", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const userBrands = await prisma.brand.findMany({
    where: { userId: user.id },
    include: {
      products: { include: { images: true } },
      _count: { select: { products: true, plans: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return c.json({ data: userBrands });
});

brands.get("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
    include: {
      products: { include: { images: true } },
      instagramConnection: true,
    },
  });

  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);
  return c.json({ data: brand });
});

brands.post("/", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const body = await c.req.json();
  const parsed = createBrandSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const brand = await prisma.brand.create({
    data: { ...parsed.data, userId: user.id },
  });

  return c.json({ data: brand }, 201);
});

brands.patch("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const existing = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!existing) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = updateBrandSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const brand = await prisma.brand.update({
    where: { id: c.req.param("id") },
    data: parsed.data,
  });

  return c.json({ data: brand });
});

brands.delete("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const existing = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!existing) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  await prisma.brand.delete({ where: { id: c.req.param("id") } });
  return c.json({ data: { success: true } });
});

// ─── Website ingestion: Phase 1 (homepage only) ───────────────────────────────
brands.post("/:id/ingest-website", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = ingestWebsiteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid URL", code: "VALIDATION_ERROR" } }, 400);
  }

  const { websiteUrl } = parsed.data;

  try {
    // Fetch homepage with 10s timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let html: string;
    try {
      const res = await fetch(websiteUrl, {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; postweekly/1.0; +https://postweekly.app)" },
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      html = await res.text();
    } finally {
      clearTimeout(timeout);
    }

    // Extract visible text and cap at 12,000 chars
    const visibleText = extractText(html).slice(0, 12000);

    // Ask Gemini to extract brand context as structured JSON
    const extractionPrompt = `You are a brand analyst. Extract brand context from the following website text.
Return ONLY valid JSON — no markdown, no explanation, no code blocks.
Use this exact schema:
{
  "one_liner": "one sentence brand summary",
  "tone_words": ["up to 4 tone adjectives"],
  "keywords": ["8 to 10 product or brand keywords"],
  "claims": ["3 to 5 key product claims or differentiators"],
  "avoid_words": ["cliché or overused words found in the text that should be avoided"],
  "location_hints": "detected country or region, or empty string",
  "cta_default": "the most natural CTA style for this brand"
}

Website text:
${visibleText}`;

    const raw = await generateText([
      { role: "user", content: extractionPrompt },
    ]);

    // Parse JSON — strip code fences if model wraps anyway
    const jsonStr = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    let extracted: any;
    try {
      extracted = JSON.parse(jsonStr);
    } catch {
      console.error("Failed to parse website ingestion JSON:", jsonStr.slice(0, 300));
      return c.json({ error: { message: "Could not extract brand context from website", code: "PARSE_ERROR" } }, 422);
    }

    // Build comma-separated strings for DB storage
    const brandContextSummary = [extracted.one_liner, (extracted.tone_words || []).join(", ")]
      .filter(Boolean)
      .join(". ");
    const brandKeywords = (extracted.keywords || []).join(", ");
    const brandClaims = (extracted.claims || []).join(". ");
    const avoidWords = (extracted.avoid_words || []).join(", ");
    const ctaDefault = extracted.cta_default || null;
    const locationHint = extracted.location_hints || null;

    // Update brand with extracted context
    const updated = await prisma.brand.update({
      where: { id: brand.id },
      data: {
        websiteUrl,
        brandContextSummary,
        brandKeywords: brandKeywords || brand.brandKeywords,
        brandClaims,
        ...(avoidWords && !brand.avoidWords ? { avoidWords } : {}),
        ...(ctaDefault && !brand.ctaPreference ? { ctaPreference: ctaDefault } : {}),
        ...(locationHint && !brand.brandLocation ? { brandLocation: locationHint } : {}),
      },
    });

    return c.json({
      data: {
        brand: updated,
        extracted: { brandContextSummary, brandKeywords, brandClaims, avoidWords, ctaDefault, locationHint },
      },
    });
  } catch (err: any) {
    if (err.name === "AbortError") {
      return c.json({ error: { message: "Website request timed out", code: "TIMEOUT" } }, 408);
    }
    console.error("Website ingestion error:", err);
    return c.json({ error: { message: "Failed to fetch website", code: "FETCH_ERROR" } }, 500);
  }
});

brands.post("/:id/parse-posting-schedule", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = parsePostingScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const frequencyOptions = FREQUENCIES.join(", ");

  try {
    const raw = await generateText([
      {
        role: "system",
        content:
          "You parse natural language posting schedule requests into JSON. " +
          "Return ONLY valid JSON with no markdown. Schema: " +
          `{"frequency":"3_per_week"|"5_per_week"|"daily"|"twice_daily","morningHour":0-23,"morningMinute":0-59,"eveningHour":0-23|null,"eveningMinute":0-59|null}`,
      },
      {
        role: "user",
        content:
          `Current: frequency=${brand.postingFrequency}, morning=${brand.postingMorningHour}:${String(brand.postingMorningMinute).padStart(2, "0")}, evening=${brand.postingEveningHour}:${String(brand.postingEveningMinute).padStart(2, "0")}.\n` +
          `Valid frequencies: ${frequencyOptions}.\n` +
          `Request: "${parsed.data.prompt}"`,
      },
    ]);

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");

    const result = JSON.parse(jsonMatch[0]) as {
      frequency?: string;
      morningHour?: number;
      morningMinute?: number;
      eveningHour?: number | null;
      eveningMinute?: number | null;
    };

    const frequency = FREQUENCIES.includes(result.frequency as (typeof FREQUENCIES)[number])
      ? result.frequency
      : brand.postingFrequency;

    return c.json({
      data: {
        frequency,
        postingMorningHour: result.morningHour ?? brand.postingMorningHour,
        postingMorningMinute: result.morningMinute ?? brand.postingMorningMinute,
        postingEveningHour: result.eveningHour ?? brand.postingEveningHour,
        postingEveningMinute: result.eveningMinute ?? brand.postingEveningMinute,
      },
    });
  } catch (err) {
    console.error("Parse posting schedule error:", err);
    return c.json(
      { error: { message: "Could not understand that schedule. Try being more specific.", code: "PARSE_ERROR" } },
      400
    );
  }
});

brands.post("/change-email/send-otp", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const body = await c.req.json();
  const newEmail = body.email?.trim()?.toLowerCase();
  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    return c.json({ error: { message: "Invalid email address", code: "VALIDATION_ERROR" } }, 400);
  }

  if (newEmail === user.email) {
    return c.json({ error: { message: "This is already your current email", code: "SAME_EMAIL" } }, 400);
  }

  // Check if email is taken by another user
  const existing = await prisma.user.findUnique({ where: { email: newEmail } });
  if (existing && existing.id !== user.id) {
    return c.json({ error: { message: "This email is already in use", code: "EMAIL_TAKEN" } }, 400);
  }

  // Use better-auth's OTP mechanism to send verification
  try {
    const res = await auth.api.sendVerificationOTP({
      body: { email: newEmail, type: "email-verification" },
    });
    return c.json({ data: { sent: true } });
  } catch (err: any) {
    console.error("Send email change OTP error:", err);
    return c.json({ error: { message: err.message || "Failed to send OTP", code: "OTP_FAILED" } }, 500);
  }
});

brands.post("/change-email/verify", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const body = await c.req.json();
  const { email, otp } = body;

  if (!email || !otp) {
    return c.json({ error: { message: "Email and OTP are required", code: "BAD_REQUEST" } }, 400);
  }

  // Check OTP directly from Verification table because better-auth verifyEmailOTP
  // might automatically sign the user in or do other things if we use auth.api directly.
  const verification = await prisma.verification.findFirst({
    where: { identifier: email },
    orderBy: { createdAt: "desc" },
  });

  if (!verification || verification.value !== otp) {
    return c.json({ error: { message: "Invalid verification code", code: "INVALID_OTP" } }, 400);
  }

  if (new Date(verification.expiresAt) < new Date()) {
    return c.json({ error: { message: "Verification code expired", code: "EXPIRED_OTP" } }, 400);
  }

  // Update user's email
  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { email, emailVerified: true },
    });

    // Delete used OTP
    await prisma.verification.delete({ where: { id: verification.id } });

    return c.json({ data: { success: true, email } });
  } catch (err: any) {
    console.error("Email update error:", err);
    return c.json({ error: { message: "Failed to update email", code: "UPDATE_FAILED" } }, 500);
  }
});

export default brands;
