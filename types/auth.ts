import type { UserRole } from "@/lib/permissions";

export interface AuthContext {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
}
