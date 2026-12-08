import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createQuoteOtpRateLimitKey,
  getClientIp,
  generateQuoteOtp,
  hashQuoteOtp,
  incrementQuoteOtpAttempts,
  normalizeRecipientEmail,
  QUOTE_OTP_MAX_ATTEMPTS,
  verifyQuoteOtp,
} from "../quote-otp";
import {
  generateQuoteActionToken,
  verifyQuoteActionToken,
} from "../preventive";

const otpSecret = "a".repeat(32);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("quote OTP security", () => {
  it("hashes codes with quote, recipient and challenge context", () => {
    vi.stubEnv("QUOTE_OTP_SECRET", otpSecret);
    const hash = hashQuoteOtp("012345", 42, " Client@Example.com ", "challenge");

    expect(hash).toMatch(/^[a-f\d]{64}$/);
    expect(verifyQuoteOtp("012345", hash, 42, "client@example.com", "challenge")).toBe(
      true
    );
    expect(verifyQuoteOtp("012345", hash, 43, "client@example.com", "challenge")).toBe(
      false
    );
    expect(verifyQuoteOtp("012345", hash, 42, "other@example.com", "challenge")).toBe(
      false
    );
    expect(verifyQuoteOtp("654321", hash, 42, "client@example.com", "challenge")).toBe(
      false
    );
  });

  it("fails closed for missing or weak OTP secrets and malformed hashes", () => {
    vi.stubEnv("QUOTE_OTP_SECRET", "");
    expect(() => hashQuoteOtp("012345", 42, "client@example.com", "challenge")).toThrow(
      "QUOTE_OTP_SECRET"
    );
    expect(
      verifyQuoteOtp("012345", "not-a-hash", 42, "client@example.com", "challenge")
    ).toBe(false);

    vi.stubEnv("QUOTE_OTP_SECRET", "short");
    expect(() =>
      hashQuoteOtp("012345", 42, "client@example.com", "challenge")
    ).toThrow("QUOTE_OTP_SECRET");
  });

  it("normalizes email and keeps rate-limit identities opaque", () => {
    vi.stubEnv("QUOTE_OTP_SECRET", otpSecret);
    expect(normalizeRecipientEmail("  Client@Example.COM ")).toBe(
      "client@example.com"
    );
    const key = createQuoteOtpRateLimitKey("email", "client@example.com");
    expect(key).toMatch(/^[a-f\d]{64}$/);
    expect(key).not.toContain("client");
  });

  it("uses a canonical proxy-provided client IP for persistent limiting", () => {
    expect(
      getClientIp(
        new Headers({
          "x-real-ip": "203.0.113.10",
          "x-forwarded-for": "spoofed, 198.51.100.20",
        })
      )
    ).toBe("203.0.113.10");
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "spoofed, 198.51.100.20" }))
    ).toBe("198.51.100.20");
    expect(getClientIp(new Headers({ "x-real-ip": "spoofed" }))).toBe("unknown");
  });

  it("generates six-digit codes and invalidates after five failed attempts", () => {
    vi.stubEnv("QUOTE_OTP_SECRET", otpSecret);
    expect(generateQuoteOtp()).toMatch(/^\d{6}$/);
    expect(QUOTE_OTP_MAX_ATTEMPTS).toBe(5);
    expect(incrementQuoteOtpAttempts(3)).toEqual({
      attempts: 4,
      invalidate: false,
    });
    expect(incrementQuoteOtpAttempts(4)).toEqual({
      attempts: 5,
      invalidate: true,
    });
  });
});

describe("quote action tokens", () => {
  it("verifies generated tokens with the configured secret", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", otpSecret);
    const token = generateQuoteActionToken(42);

    expect(verifyQuoteActionToken(42, token)).toBe(true);
    expect(verifyQuoteActionToken(43, token)).toBe(false);
  });

  it("fails closed when the configured token secret is missing", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    expect(() => generateQuoteActionToken(42)).toThrow("BETTER_AUTH_SECRET");
    expect(verifyQuoteActionToken(42, "00".repeat(32))).toBe(false);
    expect(verifyQuoteActionToken(42, `${"00".repeat(32)}zz`)).toBe(false);
  });
});
