import { azureChat, azureChatWithSystem, isAzureOpenAIAvailable } from "./azure-openai.js";
import { grokChat, isGrokAvailable } from "./grok.js";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Primary text LLM: Azure OpenAI, with optional Grok fallback. */
export async function generateText(messages: ChatMessage[]): Promise<string> {
  if (isAzureOpenAIAvailable()) {
    try {
      return await azureChat(messages);
    } catch (err) {
      console.warn("Azure chat failed, trying Grok:", err);
    }
  }

  if (isGrokAvailable()) {
    return grokChat(messages);
  }

  throw new Error("No text LLM configured (set AZURE_OPENAI_* or AZURE_GROK_*)");
}

export async function generateTextWithSystem(system: string, user: string): Promise<string> {
  return generateText([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
}
