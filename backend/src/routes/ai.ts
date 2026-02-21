import { Hono } from "hono";
import { auth } from "../auth.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../env.js";

const ai = new Hono();
const genAI = new GoogleGenerativeAI(env.GOOGLE_API_KEY);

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
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const prompt = `Write an engaging Instagram caption for "${productName}" (${productDescription || ""}).
Category: ${category || "product"}
Tone: ${tone || "professional"}
Under 200 words, include 3-5 hashtags. No markdown.`;

    const result = await model.generateContent(prompt);
    return c.json({ data: { caption: result.response.text().trim() } });
  } catch (error) {
    return c.json({ error: { message: "AI generation failed", code: "AI_ERROR" } }, 500);
  }
});

export default ai;
