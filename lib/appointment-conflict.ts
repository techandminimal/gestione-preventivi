import { db } from "@/lib/db";
import { appointment } from "@/lib/db/schema";
import { and, eq, ne } from "drizzle-orm";

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflicts: Array<{
    id: number;
    title: string;
    startDate: Date;
    durationMinutes: number;
    assignedTeam: string | null;
  }>;
}

/**
 * Verifica se un appuntamento si sovrappone temporalmente ad altri appuntamenti
 * della stessa squadra/referente tecnico (o in generale se assegnati).
 */
export async function detectAppointmentConflicts(params: {
  appointmentId?: number;
  startDate: Date;
  durationMinutes: number;
  assignedTeam?: string | null;
}): Promise<ConflictCheckResult> {
  const { appointmentId, startDate, durationMinutes, assignedTeam } = params;

  if (!assignedTeam || !assignedTeam.trim()) {
    return { hasConflict: false, conflicts: [] };
  }

  const teamClean = assignedTeam.trim();
  const newStartMs = startDate.getTime();
  const newEndMs = newStartMs + durationMinutes * 60 * 1000;

  // Cerchiamo appuntamenti non archiviati/riprogrammati della stessa squadra
  const existingAppointments = await db
    .select({
      id: appointment.id,
      title: appointment.title,
      startDate: appointment.startDate,
      durationMinutes: appointment.durationMinutes,
      assignedTeam: appointment.assignedTeam,
      status: appointment.status,
    })
    .from(appointment)
    .where(
      and(
        eq(appointment.assignedTeam, teamClean),
        appointmentId ? ne(appointment.id, appointmentId) : undefined,
        ne(appointment.status, "riprogrammato")
      )
    );

  const conflicts = existingAppointments.filter((item) => {
    const itemStartMs = new Date(item.startDate).getTime();
    const itemEndMs = itemStartMs + item.durationMinutes * 60 * 1000;

    // Sovrapposizione: Max(StartA, StartB) < Min(EndA, EndB)
    return Math.max(newStartMs, itemStartMs) < Math.min(newEndMs, itemEndMs);
  });

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}
