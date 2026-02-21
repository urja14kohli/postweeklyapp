import { env } from "../env.js";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface GrokResponse {
  choices: { message: { content: string } }[];
}

export async function grokChat(messages: ChatMessage[]): Promise<string> {
  if (!env.AZURE_GROK_BASE_URL || !env.AZURE_GROK_API_KEY) {
    throw new Error("Azure Grok not configured");
  }

  const url =
    `${env.AZURE_GROK_BASE_URL}/openai/deployments/${env.AZURE_GROK_MODEL}/chat/completions` +
    `?api-version=${env.AZURE_GROK_API_VERSION}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": env.AZURE_GROK_API_KEY,
    },
    body: JSON.stringify({
      messages,
      max_tokens: 800,
      temperature: 0.85,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("Grok API error:", res.status, errText);
    throw new Error(`Grok API error: ${res.status}`);
  }

  const data = (await res.json()) as GrokResponse;
  return data.choices[0]?.message?.content?.trim() || "";
}

export function isGrokAvailable(): boolean {
  return !!(env.AZURE_GROK_BASE_URL && env.AZURE_GROK_API_KEY);
}
