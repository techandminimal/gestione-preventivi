import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointment, commessa, preventive } from "@/lib/db/schema";
import { updateAppointmentSchema } from "@/schemas/appointment";
import { detectAppointmentConflicts } from "@/lib/appointments";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { normalizeRole, type UserRole } from "@/lib/permissions";
import type { RouteContext } from "@/types/api";

type AppointmentAuthorization = {
  commercialId: string | null;
  assignedTechnicianId: string | null;
  commessaTechnicianId: string | null;
};

function canAccessAppointment(
  role: UserRole,
  userId: string,
  record: AppointmentAuthorization
) {
  if (role === "admin") return true;
  if (role === "sales") return record.commercialId === userId;
  return (
    record.assignedTechnicianId === userId ||
    record.commessaTechnicianId === userId
  );
}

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

    const role = normalizeRole((session.user as { role?: string | null }).role);
    const { id } = await params;
    const appointmentId = Number(id);

    if (isNaN(appointmentId)) {
      return NextResponse.json(
        { error: "ID appuntamento non valido" },
        { status: 400 }
      );
    }

    const [accessRecord] = await db
      .select({
        appointment,
        commercialId: preventive.commercialId,
        commessaTechnicianId: commessa.assignedTechnicianId,
      })
      .from(appointment)
      .leftJoin(preventive, eq(appointment.preventiveId, preventive.id))
      .leftJoin(commessa, eq(appointment.commessaId, commessa.id))
      .where(eq(appointment.id, appointmentId));

    if (!accessRecord) {
      return NextResponse.json(
        { error: "Appuntamento non trovato" },
        { status: 404 }
      );
    }

    const existing = accessRecord.appointment;
    if (
      !canAccessAppointment(role, session.user.id, {
        commercialId: accessRecord.commercialId,
        assignedTechnicianId: existing.assignedTechnicianId,
        commessaTechnicianId: accessRecord.commessaTechnicianId,
      })
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updateAppointmentSchema.parse(body);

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

    const role = normalizeRole((session.user as { role?: string | null }).role);
    const { id } = await params;
    const appointmentId = Number(id);

    if (isNaN(appointmentId)) {
      return NextResponse.json(
        { error: "ID appuntamento non valido" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({
        commercialId: preventive.commercialId,
        assignedTechnicianId: appointment.assignedTechnicianId,
        commessaTechnicianId: commessa.assignedTechnicianId,
      })
      .from(appointment)
      .leftJoin(preventive, eq(appointment.preventiveId, preventive.id))
      .leftJoin(commessa, eq(appointment.commessaId, commessa.id))
      .where(eq(appointment.id, appointmentId));

    if (!existing) {
      return NextResponse.json(
        { error: "Appuntamento non trovato" },
        { status: 404 }
      );
    }

    if (!canAccessAppointment(role, session.user.id, existing)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
