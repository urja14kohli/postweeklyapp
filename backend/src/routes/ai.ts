import { Hono } from "hono";
import { auth } from "../auth.js";
import { generateText } from "../utils/llm.js";
import { sanitizeCaption } from "../utils/caption.js";

const ai = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

ai.post("/caption", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const { productName, productDescription, category, tone } = await c.req.json();

  try {
    const prompt = `Write an engaging Instagram caption for "${productName}" (${productDescription || ""}).
Category: ${category || "product"}
Tone: ${tone || "professional"}
Under 200 words, include 3-5 hashtags in all lowercase (e.g. #fragranceset not #FragranceSet). No markdown.`;

    const caption = sanitizeCaption(await generateText([{ role: "user", content: prompt }]));
    return c.json({ data: { caption } });
  } catch (error) {
    console.error("AI caption error:", error);
    return c.json({ error: { message: "AI generation failed", code: "AI_ERROR" } }, 500);
  }
});

export default ai;
