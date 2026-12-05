import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/lib/db";
import { account, user } from "@/lib/db/schema";
import { getAuthContext } from "@/lib/auth-session";
import { USER_ROLES } from "@/lib/permissions";
import { asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Il nome deve avere almeno 2 caratteri"),
  email: z.string().trim().email("Email non valida").toLowerCase(),
  password: z.string().min(8, "La password deve avere almeno 8 caratteri"),
  role: z.enum(USER_ROLES).default("sales"),
});

export async function GET() {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const users = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(isNull(user.deletedAt))
      .orderBy(asc(user.name));

    return NextResponse.json(users);
  } catch (error) {
    console.error("Errore GET /api/users:", error);
    return NextResponse.json(
      { error: "Errore nel recupero degli utenti" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dati non validi" },
        { status: 400 }
      );
    }

    const { name, email, password, role } = parsed.data;

    const existing = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Esiste già un utente con questa email" },
        { status: 409 }
      );
    }

    const userId = randomUUID();
    const passwordHash = await hashPassword(password);

    const created = await db.transaction(async (tx) => {
      const [newUser] = await tx
        .insert(user)
        .values({
          id: userId,
          name,
          email,
          emailVerified: true,
          role,
          isActive: true,
        })
        .returning({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
        });

      await tx.insert(account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      });

      return newUser;
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("Errore POST /api/users:", error);
    return NextResponse.json(
      { error: "Errore nella creazione dell'utente" },
      { status: 500 }
    );
  }
}
