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

  if (secret && authorization === `Bearer ${secret}`) {
    return true;
  }

  return false;
}
