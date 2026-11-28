import { db } from "@/lib/db";
import { customer, email, preventive, reminder } from "@/lib/db/schema";
import { parseSender, sendPreventivoEmail } from "@/lib/email";
import { and, eq, inArray, lte } from "drizzle-orm";
import type { ProcessFollowupsResult } from "@/types/reminder";
import { resolveCompanyName } from "@/lib/company-name";

export type { ProcessFollowupsResult };

let isProcessing = false;

/**
 * Elabora e invia tutti i solleciti automatici scaduti:
 * 1. Controlla i record `reminder` con `status = 'pending'` e `scheduledAt <= now`.
 * 2. Controlla anche i preventivi con `status = 'sent'` e `autoFollowup = true`
 *    la cui data di invio (`sentAt` o `createdAt`) ha superato `followupDays` giorni
 *    e che non hanno ancora ricevuto un'email di tipo `followup`.
 */
export async function processDueFollowups(): Promise<ProcessFollowupsResult> {
  if (isProcessing) {
    return { processed: 0, sent: 0, cancelled: 0, failed: 0, details: [] };
  }

  isProcessing = true;
  const result: ProcessFollowupsResult = {
    processed: 0,
    sent: 0,
    cancelled: 0,
    failed: 0,
    details: [],
  };

  try {
    const now = new Date();
    const sender = parseSender();

    // 1. Recupera tutti i reminder dovuti, inclusi quelli falliti da ritentare.
    // Il passaggio a processing è atomico e evita invii duplicati su cron concorrenti.
    const dueReminders = await db
      .select()
      .from(reminder)
      .where(
        and(
          inArray(reminder.status, ["pending", "failed"]),
          lte(reminder.scheduledAt, now)
        )
      );

    const processedPreventiveIds = new Set<number>();

    for (const rem of dueReminders) {
      const [claimed] = await db
        .update(reminder)
        .set({ status: "processing" })
        .where(
          and(
            eq(reminder.id, rem.id),
            inArray(reminder.status, ["pending", "failed"])
          )
        )
        .returning();

      if (!claimed) continue;

      result.processed += 1;
      processedPreventiveIds.add(rem.preventiveId);

      const [prev] = await db
        .select()
        .from(preventive)
        .where(eq(preventive.id, rem.preventiveId));

      // Se il preventivo non esiste più o è già stato accettato/rifiutato, annulla il reminder
      if (!prev || prev.status === "accepted" || prev.status === "rejected") {
        await db
          .update(reminder)
          .set({ status: "cancelled" })
          .where(eq(reminder.id, rem.id));
        result.cancelled += 1;
        if (prev) {
          result.details.push({
            preventiveId: prev.id,
            quoteNumber: prev.quoteNumber,
            recipient: "",
            status: "cancelled",
          });
        }
        continue;
      }

      const [cust] = await db
        .select()
        .from(customer)
        .where(eq(customer.id, prev.customerId));

      if (!cust?.email) {
        await db
          .update(reminder)
          .set({ status: "failed" })
          .where(eq(reminder.id, rem.id));
        result.failed += 1;
        continue;
      }

      const companyName = resolveCompanyName(
        prev.companyName,
        "SG Serramenti S.n.c."
      );

      const subject = `Promemoria Preventivo ${prev.quoteNumber} — ${companyName}`;

      const emailSent = await sendPreventivoEmail({
        preventivo: prev,
        customer: cust,
        recipientEmail: cust.email,
        subject,
        customMessage: rem.text,
        emailType: "followup",
      });

      await db.insert(email).values({
        preventiveId: prev.id,
        commercialId: rem.commercialId,
        mittente: sender.email,
        destinatario: cust.email,
        object: subject,
        body:
          rem.text ||
          `Sollecito automatico proposta commerciale ${prev.quoteNumber} inviato a ${cust.name} (${cust.email}).`,
        emailType: "followup",
        status: emailSent ? "sent" : "failed",
        sentAt: emailSent ? now : null,
      });

      await db
        .update(reminder)
        .set({ status: emailSent ? "sent" : "failed" })
        .where(eq(reminder.id, rem.id));

      if (emailSent) {
        result.sent += 1;
        result.details.push({
          preventiveId: prev.id,
          quoteNumber: prev.quoteNumber,
          recipient: cust.email,
          status: "sent",
        });
      } else {
        result.failed += 1;
        result.details.push({
          preventiveId: prev.id,
          quoteNumber: prev.quoteNumber,
          recipient: cust.email,
          status: "failed",
        });
      }
    }

    // 2. Controlla i preventivi con status = 'sent' e autoFollowup = true
    // che non hanno reminder pendenti ma hanno superato followupDays senza ricevere followup
    const sentAutoPreventivi = await db
      .select()
      .from(preventive)
      .where(
        and(eq(preventive.status, "sent"), eq(preventive.autoFollowup, true))
      );

    for (const prev of sentAutoPreventivi) {
      if (processedPreventiveIds.has(prev.id)) continue;

      const referenceDate = prev.sentAt
        ? new Date(prev.sentAt)
        : new Date(prev.createdAt);
      const followupDays = prev.followupDays ?? 3;
      const dueTime =
        referenceDate.getTime() + Math.max(0, followupDays) * 24 * 60 * 60 * 1000;

      if (now.getTime() < dueTime) {
        continue;
      }

      // Verifica se è già stato inviato un followup per questo preventivo
      const existingEmails = await db
        .select()
        .from(email)
        .where(eq(email.preventiveId, prev.id));

      const alreadyFollowedUp = existingEmails.some(
        (e) => e.emailType === "followup" && e.status === "sent"
      );
      if (alreadyFollowedUp) {
        continue;
      }

      // Verifica se esiste già un reminder pending futuro
      const existingReminders = await db
        .select()
        .from(reminder)
        .where(
          and(
            eq(reminder.preventiveId, prev.id),
            eq(reminder.status, "pending")
          )
        );
      if (existingReminders.length > 0) {
        continue;
      }

      const [cust] = await db
        .select()
        .from(customer)
        .where(eq(customer.id, prev.customerId));

      if (!cust?.email) continue;

      result.processed += 1;

      const companyName = resolveCompanyName(
        prev.companyName,
        "SG Serramenti S.n.c."
      );

      const subject = `Promemoria Preventivo ${prev.quoteNumber} — ${companyName}`;
      const reminderText = `Gentile ${cust.name}, ti inviamo un cortese promemoria in merito alla nostra proposta commerciale ${prev.quoteNumber} del ${referenceDate.toLocaleDateString("it-IT")}. Restiamo a disposizione per qualsiasi chiarimento o per concordare il rilievo misure in cantiere.`;

      const emailSent = await sendPreventivoEmail({
        preventivo: prev,
        customer: cust,
        recipientEmail: cust.email,
        subject,
        customMessage: reminderText,
        emailType: "followup",
      });

      const [insertedEmail] = await db
        .insert(email)
        .values({
          preventiveId: prev.id,
          commercialId: prev.commercialId,
          mittente: sender.email,
          destinatario: cust.email,
          object: subject,
          body: reminderText,
          emailType: "followup",
          status: emailSent ? "sent" : "failed",
          sentAt: emailSent ? now : null,
        })
        .returning();

      if (insertedEmail) {
        await db.insert(reminder).values({
          preventiveId: prev.id,
          emailsId: insertedEmail.id,
          commercialId: prev.commercialId,
          text: reminderText,
          triggerType: "auto_followup",
          scheduledAt: new Date(dueTime),
          status: emailSent ? "sent" : "failed",
        });
      }

      if (emailSent) {
        result.sent += 1;
        result.details.push({
          preventiveId: prev.id,
          quoteNumber: prev.quoteNumber,
          recipient: cust.email,
          status: "sent",
        });
      } else {
        result.failed += 1;
        result.details.push({
          preventiveId: prev.id,
          quoteNumber: prev.quoteNumber,
          recipient: cust.email,
          status: "failed",
        });
      }
    }

    return result;
  } finally {
    isProcessing = false;
  }
}

/**
 * Pianifica un record `reminder` automatico quando viene inviata la prima email di un preventivo
 * con `autoFollowup = true`.
 */
export async function scheduleAutoFollowupReminder(params: {
  preventiveId: number;
  emailId: number;
  commercialId: string;
  quoteNumber: string;
  customerName: string;
  followupDays: number;
  baseDate?: Date;
}) {
  const {
    preventiveId,
    emailId,
    commercialId,
    quoteNumber,
    customerName,
    followupDays,
    baseDate = new Date(),
  } = params;

  const days = Math.max(0, followupDays ?? 3);
  const scheduledAt = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
  const text = `Gentile ${customerName}, ti inviamo un cortese promemoria in merito alla nostra proposta commerciale ${quoteNumber}. Rimaniamo a completa disposizione per eventuali chiarimenti tecnici o per pianificare il rilievo misure esecutivo.`;

  // Se esiste già un reminder pending per questo preventivo, aggiorna scheduledAt e text
  const existing = await db
    .select()
    .from(reminder)
    .where(
      and(
        eq(reminder.preventiveId, preventiveId),
        eq(reminder.status, "pending")
      )
    );

  if (existing.length > 0) {
    const [updated] = await db
      .update(reminder)
      .set({
        emailsId: emailId,
        text,
        scheduledAt,
      })
      .where(eq(reminder.id, existing[0].id))
      .returning();
    return updated ?? existing[0];
  }

  const [created] = await db
    .insert(reminder)
    .values({
      preventiveId,
      emailsId: emailId,
      commercialId,
      text,
      triggerType: "auto_followup",
      scheduledAt,
      status: "pending",
    })
    .returning();

  return created;
}
