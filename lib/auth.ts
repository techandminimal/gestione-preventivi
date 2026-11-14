import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  trustedOrigins: (request?: Request) => {
    const origins = [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "https://gestione-preventivi-gilt.vercel.app",
      process.env.BETTER_AUTH_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : undefined,
    ];

    if (request) {
      const origin = request.headers.get("origin");
      if (origin && /^https:\/\/gestione-preventivi.*\.vercel\.app$/.test(origin)) {
        origins.push(origin);
      }
    }

    return origins.filter(Boolean) as string[];
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "sales",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      deletedAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    // Registrazione pubblica disattivata: abilitarla solo temporaneamente con ALLOW_SIGNUP=true
    disableSignUp: process.env.ALLOW_SIGNUP !== "true",
  },
  plugins: [nextCookies()],
});
