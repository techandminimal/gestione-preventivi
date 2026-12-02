import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointment, customer, commessa, preventive } from "@/lib/db/schema";
import { createAppointmentSchema } from "@/schemas/appointment";
import { detectAppointmentConflicts } from "@/lib/appointment-conflict";
import { and, asc, eq, gte, lte, or } from "drizzle-orm";
import { z } from "zod";
import { normalizeRole } from "@/lib/permissions";
import type { AppointmentStatus, AppointmentType } from "@/types/appointment";

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const customerIdParam = searchParams.get("customerId");
    const commessaIdParam = searchParams.get("commessaId");
    const preventiveIdParam = searchParams.get("preventiveId");
    const typeParam = searchParams.get("type") as AppointmentType | null;
    const statusParam = searchParams.get("status") as AppointmentStatus | null;
    const teamParam = searchParams.get("assignedTeam");
    const fromParam = searchParams.get("startDateFrom");
    const toParam = searchParams.get("startDateTo");

    const conditions = [];

    if (role === "technician") {
      conditions.push(
        or(
          eq(appointment.assignedTechnicianId, session.user.id),
          eq(commessa.assignedTechnicianId, session.user.id)
        )
      );
    } else if (role === "sales") {
      conditions.push(eq(preventive.commercialId, session.user.id));
    }

    if (customerIdParam) {
      const cId = Number(customerIdParam);
      if (!isNaN(cId)) conditions.push(eq(appointment.customerId, cId));
    }

    if (commessaIdParam) {
      const comId = Number(commessaIdParam);
      if (!isNaN(comId)) conditions.push(eq(appointment.commessaId, comId));
    }

    if (preventiveIdParam) {
      const pId = Number(preventiveIdParam);
      if (!isNaN(pId)) conditions.push(eq(appointment.preventiveId, pId));
    }

    if (typeParam) {
      conditions.push(eq(appointment.type, typeParam));
    }

    if (statusParam) {
      conditions.push(eq(appointment.status, statusParam));
    }

    if (teamParam) {
      conditions.push(eq(appointment.assignedTeam, teamParam));
    }

    if (fromParam) {
      const fromDate = new Date(fromParam);
      if (!isNaN(fromDate.getTime())) {
        conditions.push(gte(appointment.startDate, fromDate));
      }
    }

    if (toParam) {
      const toDate = new Date(toParam);
      if (!isNaN(toDate.getTime())) {
        conditions.push(lte(appointment.startDate, toDate));
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const appointments = await db
      .select({
        id: appointment.id,
        customerId: appointment.customerId,
        commessaId: appointment.commessaId,
        preventiveId: appointment.preventiveId,
        type: appointment.type,
        title: appointment.title,
        status: appointment.status,
        startDate: appointment.startDate,
        durationMinutes: appointment.durationMinutes,
        address: appointment.address,
        assignedTeam: appointment.assignedTeam,
        notes: appointment.notes,
        createdAt: appointment.createdAt,
        updatedAt: appointment.updatedAt,
        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
        },
        commessa: {
          id: commessa.id,
          code: commessa.code,
          phase: commessa.phase,
        },
        preventive: {
          id: preventive.id,
          quoteNumber: preventive.quoteNumber,
          status: preventive.status,
        },
      })
      .from(appointment)
      .innerJoin(customer, eq(appointment.customerId, customer.id))
      .leftJoin(commessa, eq(appointment.commessaId, commessa.id))
      .leftJoin(preventive, eq(appointment.preventiveId, preventive.id))
      .where(whereClause)
      .orderBy(asc(appointment.startDate));

    // Identifica e segnala conflitti orari per ciascun appuntamento
    const mappedWithConflicts = appointments.map((apt, index, all) => {
      if (!apt.assignedTeam) {
        return { ...apt, hasConflict: false, conflictDetails: [] };
      }

      const aptStart = new Date(apt.startDate).getTime();
      const aptEnd = aptStart + apt.durationMinutes * 60 * 1000;

      const conflicts = all.filter((other) => {
        if (other.id === apt.id) return false;
        if (other.assignedTeam !== apt.assignedTeam) return false;
        if (other.status === "riprogrammato") return false;

        const otherStart = new Date(other.startDate).getTime();
        const otherEnd = otherStart + other.durationMinutes * 60 * 1000;

        return Math.max(aptStart, otherStart) < Math.min(aptEnd, otherEnd);
      });

      return {
        ...apt,
        hasConflict: conflicts.length > 0,
        conflictDetails: conflicts.map(
          (c) =>
            `Sovrapposizione con "${c.title}" (${new Date(c.startDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`
        ),
      };
    });

    return NextResponse.json(mappedWithConflicts, { status: 200 });
  } catch (error) {
    console.error("[GET /api/appointment] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento degli appuntamenti" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

    const body = await request.json();
    const validatedData = createAppointmentSchema.parse(body);

    // Controllo conflitti di orario per la squadra/referente assegnato
    const conflictCheck = await detectAppointmentConflicts({
      startDate: validatedData.startDate,
      durationMinutes: validatedData.durationMinutes,
      assignedTeam: validatedData.assignedTeam,
    });

    const [newAppointment] = await db
      .insert(appointment)
      .values(validatedData)
      .returning();

    return NextResponse.json(
      {
        ...newAppointment,
        hasConflict: conflictCheck.hasConflict,
        conflictDetails: conflictCheck.conflicts.map(
          (c) =>
            `Attenzione: conflitto di orario con "${c.title}" per la squadra ${c.assignedTeam}`
        ),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[POST /api/appointment] Error:", error);
    return NextResponse.json(
      { error: "Errore durante la creazione dell'appuntamento" },
      { status: 500 }
    );
  }
}
