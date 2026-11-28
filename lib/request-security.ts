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
