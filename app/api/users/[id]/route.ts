import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { session, user } from "@/lib/db/schema";
import { getAuthContext } from "@/lib/auth-session";
import { USER_ROLES } from "@/lib/permissions";
import { eq } from "drizzle-orm";
import { z } from "zod";

const updateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    const [updated] = await db
      .update(user)
      .set({
        ...(parsed.role !== undefined ? { role: parsed.role } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      })
      .where(eq(user.id, id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      });

    if (!updated) {
      return NextResponse.json({ error: "Utente non trovato" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Errore PATCH /api/users/[id]:", error);
    return NextResponse.json(
      { error: "Errore nell'aggiornamento dell'utente" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (id === authCtx.userId) {
      return NextResponse.json(
        { error: "Non puoi rimuovere il tuo stesso account" },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .update(user)
      .set({
        deletedAt: new Date(),
        isActive: false,
      })
      .where(eq(user.id, id))
      .returning({ id: user.id });

    if (!deleted) {
      return NextResponse.json({ error: "Utente non trovato" }, { status: 404 });
    }

    await db.delete(session).where(eq(session.userId, id));

    return NextResponse.json({ ok: true, id: deleted.id });
  } catch (error) {
    console.error("Errore DELETE /api/users/[id]:", error);
    return NextResponse.json(
      { error: "Errore nella rimozione dell'utente" },
      { status: 500 }
    );
  }
}
