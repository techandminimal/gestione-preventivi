import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { normalizeRole } from "@/lib/permissions";
import type { AuthContext } from "@/types";

export type { AuthContext };

export async function getAuthContext(): Promise<AuthContext | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const rawRole = (session.user as { role?: string | null }).role;
  return {
    userId: session.user.id,
    role: normalizeRole(rawRole),
    name: session.user.name,
    email: session.user.email,
  };
}

export function isAuthorizedCronRequest({
  authorization,
  cronSecret,
  nodeEnv,
}: {
  authorization: string | null;
  cronSecret: string | undefined;
  nodeEnv: string | undefined;
}): boolean {
  const secret = cronSecret?.trim();

  if (nodeEnv === "production" && !secret) {
    return false;
  }

  if (!secret || !authorization) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizedOrigin(value: string | null | undefined): string | null {
  if (!value) return null;

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function isMutationRequest(method: string): boolean {
  return MUTATING_METHODS.has(method.toUpperCase());
}

export function isSafeMutationRequest({
  method,
  origin,
  secFetchSite,
  currentOrigin,
  allowedOrigins = [],
}: {
  method: string;
  origin: string | null;
  secFetchSite: string | null;
  currentOrigin: string;
  allowedOrigins?: Array<string | undefined>;
}): boolean {
  if (!isMutationRequest(method)) return true;

  if (secFetchSite?.toLowerCase() === "cross-site") {
    return false;
  }

  if (!origin) {
    return false;
  }

  const normalizedRequestOrigin = normalizedOrigin(origin);
  if (!normalizedRequestOrigin) return false;

  const allowed = new Set(
    [
      normalizedOrigin(currentOrigin),
      ...allowedOrigins
        .map(normalizedOrigin)
        .filter((value): value is string => Boolean(value)),
    ].filter((value): value is string => Boolean(value))
  );

  return allowed.has(normalizedRequestOrigin);
}
