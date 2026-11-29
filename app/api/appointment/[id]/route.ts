import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointment } from "@/lib/db/schema";
import { updateAppointmentSchema } from "@/schemas/appointment";
import { detectAppointmentConflicts } from "@/lib/appointment-conflict";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { RouteContext } from "@/types/api";

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Non autorizzato. Effettua il login." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const appointmentId = Number(id);

    if (isNaN(appointmentId)) {
      return NextResponse.json(
        { error: "ID appuntamento non valido" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = updateAppointmentSchema.parse(body);

    const [existing] = await db
      .select()
      .from(appointment)
      .where(eq(appointment.id, appointmentId));

    if (!existing) {
      return NextResponse.json(
        { error: "Appuntamento non trovato" },
        { status: 404 }
      );
    }

    // Controllo conflitti se vengono modificate data, durata o squadra
    const targetStartDate = validatedData.startDate ?? existing.startDate;
    const targetDuration = validatedData.durationMinutes ?? existing.durationMinutes;
    const targetTeam =
      validatedData.assignedTeam !== undefined
        ? validatedData.assignedTeam
        : existing.assignedTeam;

    const conflictCheck = await detectAppointmentConflicts({
      appointmentId,
      startDate: new Date(targetStartDate),
      durationMinutes: targetDuration,
      assignedTeam: targetTeam,
    });

    const [updated] = await db
      .update(appointment)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(appointment.id, appointmentId))
      .returning();

    return NextResponse.json(
      {
        ...updated,
        hasConflict: conflictCheck.hasConflict,
        conflictDetails: conflictCheck.conflicts.map(
          (c) =>
            `Attenzione: conflitto di orario con "${c.title}" per la squadra ${c.assignedTeam}`
        ),
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/appointment/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'aggiornamento dell'appuntamento" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Non autorizzato. Effettua il login." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const appointmentId = Number(id);

    if (isNaN(appointmentId)) {
      return NextResponse.json(
        { error: "ID appuntamento non valido" },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(appointment)
      .where(eq(appointment.id, appointmentId))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Appuntamento non trovato" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Appuntamento rimosso con successo" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/appointment/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante la cancellazione dell'appuntamento" },
      { status: 500 }
    );
  }
}
