import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db, schema } from "@/db";
import { sendEmail } from "@/lib/email";

/**
 * Better Auth: email + password, email verification, password reset, and the
 * admin plugin (roles, suspend/ban, session revocation). Sessions live in the
 * `session` table and an httpOnly cookie.
 */
if (
  process.env.NODE_ENV === "production" &&
  !process.env.BETTER_AUTH_SECRET &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  throw new Error("BETTER_AUTH_SECRET is not set. Add it in the Vercel project's environment variables.");
}

const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** Origins allowed to call the auth API (CSRF protection). */
const trustedOrigins = [
  baseURL,
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`, // preview deployments
  process.env.NODE_ENV === "development" ? "http://localhost:*" : undefined,
].filter((o): o is string => Boolean(o));

export const auth = betterAuth({
  appName: "ChopNow",
  baseURL,
  trustedOrigins,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your ChopNow password",
        text: `Hi ${user.name},\n\nSomeone asked to reset your ChopNow password. If it was you, open this link within 1 hour:\n\n${url}\n\nIf it wasn't you, you can ignore this email.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirm your ChopNow email",
        text: `Welcome to ChopNow, ${user.name}!\n\nConfirm your email address to start ordering:\n\n${url}`,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  telemetry: { enabled: false },
  plugins: [
    admin({
      defaultRole: "customer",
      adminRoles: ["admin"],
      bannedUserMessage: "This account has been suspended. Contact ChopNow support if you think this is a mistake.",
    }),
    nextCookies(), // must be last: lets Server Actions set auth cookies
  ],
});

export type Session = typeof auth.$Infer.Session;
