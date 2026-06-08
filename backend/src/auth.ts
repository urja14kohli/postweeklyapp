import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { prisma } from "./db.js";
import { env } from "./env.js";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.USE_HTTP === "true" ? "http://localhost:3000" : "https://localhost:3000",
  emailAndPassword: { enabled: false },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp }) {
        console.log(`\n========================================`);
        console.log(`  OTP for ${email}: ${otp}`);
        console.log(`========================================\n`);

        if (env.SMTP_USER && env.SMTP_PASS) {
          try {
            const nodemailer = await import("nodemailer");
            const port = Number(env.SMTP_PORT);
            const transporter = nodemailer.createTransport({
              host: env.SMTP_HOST,
              port,
              secure: port === 465,
              auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
            });
            await transporter.sendMail({
              from: env.FROM_EMAIL,
              to: email,
              subject: "Your postweekly verification code",
              html: `<p>Your verification code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`,
            });
            console.log(`Email sent to ${email}`);
          } catch (err) {
            console.warn(`Email failed (OTP is printed above, use it directly):`, (err as Error).message);
          }
        }
      },
    }),
  ],
  trustedOrigins: ["http://localhost:8000", "https://localhost:3000"],
});
