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
