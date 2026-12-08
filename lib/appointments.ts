// Solo lato server: importare esclusivamente da route API.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { appointment, customer } from "@/lib/db/schema";
import { parseQuoteModules } from "@/lib/preventive";
import type { Preventivo } from "@/types/preventive";

type DatabaseTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const DEFAULT_LEAD_DAYS = 7;
const DAYS_PER_UNIT: Record<string, number> = {
  giorn: 1,
  gg: 1,
  settiman: 7,
  sett: 7,
  mes: 30,
};

/**
 * Converte una tempistica testuale in giorni, prendendo il valore massimo.
 * Es. "3-4 settimane" -> 28, "10 giorni" -> 10, "2 mesi" -> 60.
 * Restituisce null se il testo non Ã¨ interpretabile.
 */
export function parseTimelineToDays(text: string): number | null {
  if (!text) return null;
  const normalized = text.toLowerCase();
  const re = /(\d+)(?:\s*[-â€“\/a]\s*(\d+))?\s*(giorn\w*|gg|settiman\w*|sett\w*|mes\w*)/g;
  let max: number | null = null;

  for (const match of normalized.matchAll(re)) {
    const value = Math.max(Number(match[1]), Number(match[2] ?? 0));
    const unitKey = Object.keys(DAYS_PER_UNIT).find((k) => match[3].startsWith(k));
    if (!unitKey || !value) continue;
    const days = value * DAYS_PER_UNIT[unitKey];
    max = max === null ? days : Math.max(max, days);
  }

  return max;
}

/** Calcola la data di inizio lavori: data prevista manuale se presente, altrimenti oggi + tempistica piÃ¹ lunga, in giorno feriale alle 09:00. */
export function computeWorkStartDate(preventivo: Preventivo, from = new Date()): Date {
  if (preventivo.plannedWorkDate) {
    const manual = new Date(preventivo.plannedWorkDate);
    if (!Number.isNaN(manual.getTime())) {
      manual.setHours(9, 0, 0, 0);
      return manual;
    }
  }

  const modules = parseQuoteModules(preventivo.modules);
  const candidates = [
    ...modules.map((m) => parseTimelineToDays(m.timeline)),
    parseTimelineToDays(preventivo.timeline ?? ""),
  ].filter((d): d is number => d !== null);

  const leadDays = candidates.length > 0 ? Math.max(...candidates) : DEFAULT_LEAD_DAYS;

  const start = new Date(from);
  start.setDate(start.getDate() + leadDays);
  start.setHours(9, 0, 0, 0);
  if (start.getDay() === 6) start.setDate(start.getDate() + 2);
  if (start.getDay() === 0) start.setDate(start.getDate() + 1);
  return start;
}

/**
 * Crea (una sola volta) l'appuntamento di lavoro in calendario per un preventivo accettato.
 */
export async function ensureAppointmentForAcceptedQuote(
  preventivo: Preventivo,
  executor: typeof db | DatabaseTransaction = db
): Promise<void> {
  const [existing] = await executor
    .select({ id: appointment.id })
    .from(appointment)
    .where(eq(appointment.preventiveId, preventivo.id));
  if (existing) return;

  const [cust] = await executor
    .select({ address: customer.address })
    .from(customer)
    .where(eq(customer.id, preventivo.customerId));

  await executor.insert(appointment).values({
    customerId: preventivo.customerId,
    preventiveId: preventivo.id,
    type: "posa",
    title: `Lavoro Preventivo ${preventivo.quoteNumber}`,
    status: "proposto",
    startDate: computeWorkStartDate(preventivo),
    durationMinutes: 120,
    address: preventivo.recipientAddress || cust?.address || "",
    notes:
      preventivo.objective ||
      "Appuntamento generato automaticamente dall'accettazione del preventivo.",
  });
}
import { and, ne } from "drizzle-orm";
import type { ConflictCheckResult } from "@/types";

export type { ConflictCheckResult };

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
