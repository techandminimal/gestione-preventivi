import crypto from "node:crypto";
import { isIP } from "node:net";

export const QUOTE_OTP_MAX_ATTEMPTS = 5;
export const QUOTE_OTP_TTL_MS = 10 * 60 * 1000;
export const QUOTE_OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
export const QUOTE_OTP_RATE_LIMITS = {
  ip: 5,
  quote: 3,
  email: 3,
} as const;

function getOtpSecret(): string {
  const secret = process.env.QUOTE_OTP_SECRET?.trim();
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("QUOTE_OTP_SECRET must be configured with at least 32 bytes");
  }
  return secret;
}

export function normalizeRecipientEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function incrementQuoteOtpAttempts(attempts: number): {
  attempts: number;
  invalidate: boolean;
} {
  const nextAttempts = Math.max(0, attempts) + 1;
  return {
    attempts: nextAttempts,
    invalidate: nextAttempts >= QUOTE_OTP_MAX_ATTEMPTS,
  };
}

export function getClientIp(headers: Headers): string {
  const normalizeIp = (raw: string | null): string | null => {
    if (!raw) return null;
    const ip = raw.trim().replace(/^\[([^\]]+)\](?::\d+)?$/, "$1");
    return isIP(ip) ? ip.toLowerCase() : null;
  };
  const directIp = normalizeIp(headers.get("x-real-ip"));
  if (directIp) return directIp;

  const forwardedIps = headers.get("x-forwarded-for")?.split(",").reverse() ?? [];
  return forwardedIps.map((ip) => normalizeIp(ip)).find(Boolean) ?? "unknown";
}

export function generateQuoteOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashQuoteOtp(
  code: string,
  quoteId: number,
  recipientEmail: string,
  challengeId: string
): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(
      `quote-otp:${quoteId}:${normalizeRecipientEmail(recipientEmail)}:${challengeId}:${code}`
    )
    .digest("hex");
}

export function verifyQuoteOtp(
  code: string,
  expectedHash: string,
  quoteId: number,
  recipientEmail: string,
  challengeId: string
): boolean {
  if (!/^\d{6}$/.test(code) || !/^[a-f\d]{64}$/i.test(expectedHash)) {
    return false;
  }

  try {
    const actual = Buffer.from(
      hashQuoteOtp(code, quoteId, recipientEmail, challengeId),
      "hex"
    );
    const expected = Buffer.from(expectedHash, "hex");
    return (
      actual.length === expected.length &&
      crypto.timingSafeEqual(actual, expected)
    );
  } catch {
    return false;
  }
}

export function createQuoteOtpRateLimitKey(
  dimension: "ip" | "quote" | "email",
  value: string
): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`quote-otp-rate:${dimension}:${value}`)
    .digest("hex");
}
