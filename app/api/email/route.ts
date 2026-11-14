import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createEmailSchema } from "@/schemas/email";
import { customer, email, preventive, reminder } from "@/lib/db/schema";
import { parseSender, sendPreventivoEmail } from "@/lib/email";
import { scheduleAutoFollowupReminder } from "@/lib/followup";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createEmailSchema.parse(body);

        const [foundPreventive] = await db
            .select()
            .from(preventive)
            .where(eq(preventive.id, validatedData.preventiveId));

        if (!foundPreventive) {
            return NextResponse.json({ error: "Preventivo not found" }, { status: 404 });
        }

        const [foundCustomer] = await db
            .select()
            .from(customer)
            .where(eq(customer.id, foundPreventive.customerId));

        if (!foundCustomer) {
            return NextResponse.json({ error: "Customer not found" }, { status: 404 });
        }

        const sender = parseSender(validatedData.mittente);
        const recipientEmail = (validatedData.destinatario || foundCustomer.email).trim();
        const companyName =
            foundPreventive.companyName &&
            foundPreventive.companyName !== "Infissi & Design S.r.l." &&
            foundPreventive.companyName !== "Rossi Serramenti & Design"
                ? foundPreventive.companyName
                : "SG Serramenti S.n.c.";

        const isFollowup = validatedData.emailType === "followup";
        const resolvedSubject =
            validatedData.object?.trim() ||
            (isFollowup
                ? `Promemoria Preventivo ${foundPreventive.quoteNumber} — ${companyName}`
                : `Preventivo ${foundPreventive.quoteNumber} — ${companyName}`);

        const resolvedBody =
            validatedData.body?.trim() ||
            (isFollowup
                ? `Sollecito proposta commerciale ${foundPreventive.quoteNumber} inviato a ${foundCustomer.name} (${recipientEmail}).`
                : `Trasmissione proposta commerciale ${foundPreventive.quoteNumber} a ${foundCustomer.name} (${recipientEmail}).`);

        let emailSent = false;
        try {
            emailSent = await sendPreventivoEmail({
                preventivo: foundPreventive,
                customer: foundCustomer,
                recipientEmail,
                subject: resolvedSubject,
                customMessage: validatedData.body,
                emailType: validatedData.emailType,
            });
        } catch (err) {
            console.error("[POST /api/email] Invio email fallito:", err);
        }

        const now = new Date();
        const newEmail = await db
            .insert(email)
            .values({
                preventiveId: foundPreventive.id,
                commercialId: validatedData.commercialId,
                mittente: sender.email,
                destinatario: recipientEmail,
                object: resolvedSubject,
                body: resolvedBody,
                emailType: validatedData.emailType,
                status: emailSent ? "sent" : "failed",
                sentAt: emailSent ? now : validatedData.sentAt,
            })
            .returning();

        const createdEmail = newEmail[0];

        if (emailSent && createdEmail) {
            await db
                .update(preventive)
                .set({
                    sentAt: now,
                    ...(foundPreventive.status === "draft" ? { status: "sent" } : {}),
                })
                .where(eq(preventive.id, foundPreventive.id));

            if (isFollowup) {
                // Se è stato inviato un sollecito, segna come 'sent' eventuali reminder pending
                await db
                    .update(reminder)
                    .set({ status: "sent" })
                    .where(
                        and(
                            eq(reminder.preventiveId, foundPreventive.id),
                            eq(reminder.status, "pending")
                        )
                    );
            } else if (foundPreventive.autoFollowup) {
                await scheduleAutoFollowupReminder({
                    preventiveId: foundPreventive.id,
                    emailId: createdEmail.id,
                    commercialId: validatedData.commercialId,
                    quoteNumber: foundPreventive.quoteNumber,
                    customerName: foundCustomer.name,
                    followupDays: foundPreventive.followupDays,
                    baseDate: now,
                });
            }
        }

        if (!emailSent) {
            return NextResponse.json(
                { error: "Invio email tramite Brevo non riuscito", email: createdEmail },
                { status: 502 }
            );
        }

        return NextResponse.json(createdEmail, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create and send email" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const preventiveIdParam =
            searchParams.get("preventiveId") ?? searchParams.get("preventivoId");
        const commercialIdParam = searchParams.get("commercialId");

        const conditions = [];

        if (preventiveIdParam) {
            const preventiveId = Number(preventiveIdParam);
            if (!isNaN(preventiveId)) {
                conditions.push(eq(email.preventiveId, preventiveId));
            }
        }

        if (commercialIdParam) {
            conditions.push(eq(email.commercialId, commercialIdParam));
        }

        const emails = conditions.length > 0
            ? await db.select().from(email).where(and(...conditions))
            : await db.select().from(email);

        return NextResponse.json(emails);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch emails" }, { status: 500 });
    }
}
