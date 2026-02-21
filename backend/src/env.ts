import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("3000"),
  BETTER_AUTH_SECRET: z.string().min(1),
  GOOGLE_API_KEY: z.string().min(1),
  SMTP_HOST: z.string().default("smtp.resend.com"),
  SMTP_PORT: z.string().default("465"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  FROM_EMAIL: z.string().default("onboarding@resend.dev"),
  INSTAGRAM_APP_ID: z.string().optional(),
  INSTAGRAM_APP_SECRET: z.string().optional(),
  INSTAGRAM_REDIRECT_URI: z.string().optional(),
  FACEBOOK_REDIRECT_URI: z.string().optional(),
  AZURE_GROK_BASE_URL: z.string().optional(),
  AZURE_GROK_API_KEY: z.string().optional(),
  AZURE_GROK_API_VERSION: z.string().default("2024-05-01-preview"),
  AZURE_GROK_MODEL: z.string().default("grok-3"),
});

export const env = envSchema.parse(process.env);
