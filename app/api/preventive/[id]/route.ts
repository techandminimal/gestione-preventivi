import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { updatepreventiveSchema } from "@/schemas/preventive";
import { customer, email, preventive, reminder, commessa } from "@/lib/db/schema";
import { generateCommessaCode } from "@/lib/commessa";
import { parseSender, sendPreventivoEmail } from "@/lib/email";
import {
    processDueFollowups,
    scheduleAutoFollowupReminder,
} from "@/lib/followup";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth-session";

import type { RouteContext } from "@/types/api";

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        const foundpreventive = await db
            .select()
            .from(preventive)
            .where(eq(preventive.id, preventiveId));

        if (foundpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        if (authCtx.role === "sales" && foundpreventive[0].commercialId !== authCtx.userId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json(foundpreventive[0], { status: 200 });
    } catch {
        return NextResponse.json({ error: "Failed to fetch preventive" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        if (authCtx.role === "sales") {
            const [existing] = await db
                .select({ commercialId: preventive.commercialId })
                .from(preventive)
                .where(eq(preventive.id, preventiveId));
            if (!existing) {
                return NextResponse.json({ error: "preventive not found" }, { status: 404 });
            }
            if (existing.commercialId !== authCtx.userId) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }
        }

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        const body = await request.json();
        const resendEmail = body?.resendEmail === true;
        const validatedData = updatepreventiveSchema.parse(body);

        const [currentPreventive] = await db
            .select()
            .from(preventive)
            .where(eq(preventive.id, preventiveId));

        if (!currentPreventive) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        if (currentPreventive.status === "accepted") {
            return NextResponse.json(
                { error: "Un preventivo firmato e accettato è immutabile e non può essere modificato" },
                { status: 409 }
            );
        }

        if (
            resendEmail &&
            (currentPreventive.status === "accepted" ||
                currentPreventive.status === "rejected")
        ) {
            return NextResponse.json(
                { error: "Un preventivo accettato o rifiutato non può essere reinviato" },
                { status: 409 }
            );
        }

        const updatedpreventive = await db
            .update(preventive)
            .set({
                ...validatedData,
                ...(resendEmail ? { status: "sent", pdfUrl: null } : {}),
            })
            .where(eq(preventive.id, preventiveId))
            .returning();

        if (updatedpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        let updated = updatedpreventive[0];

        if (resendEmail) {
            try {
                const [foundCustomer] = await db
                    .select()
                    .from(customer)
                    .where(eq(customer.id, updated.customerId));

                if (foundCustomer?.email) {
                    const sender = parseSender();
                    const companyName =
                        process.env.COMPANY_NAME ||
                        updated.companyName ||
                        "SG Serramenti S.n.c.";
                    const subject = `Preventivo aggiornato ${updated.quoteNumber} — ${companyName}`;

                    const emailSent = await sendPreventivoEmail({
                        preventivo: updated,
                        customer: foundCustomer,
                        recipientEmail: foundCustomer.email,
                        subject,
                        emailType: "initial_quote",
                    });

                    const now = new Date();
                    const [insertedEmail] = await db
                        .insert(email)
                        .values({
                            preventiveId: updated.id,
                            commercialId: updated.commercialId,
                            mittente: sender.email,
                            destinatario: foundCustomer.email,
                            object: subject,
                            body: `Invio preventivo aggiornato ${updated.quoteNumber} a ${foundCustomer.name} (${foundCustomer.email}).`,
                            emailType: "initial_quote",
                            status: emailSent ? "sent" : "failed",
                            sentAt: emailSent ? now : null,
                        })
                        .returning();

                    if (emailSent) {
                        const [withSentAt] = await db
                            .update(preventive)
                            .set({ sentAt: now, status: "sent" })
                            .where(eq(preventive.id, updated.id))
                            .returning();
                        if (withSentAt) {
                            updated = withSentAt;
                        }

                        if (updated.autoFollowup && insertedEmail) {
                            await scheduleAutoFollowupReminder({
                                preventiveId: updated.id,
                                emailId: insertedEmail.id,
                                commercialId: updated.commercialId,
                                quoteNumber: updated.quoteNumber,
                                customerName: foundCustomer.name,
                                followupDays: updated.followupDays,
                                baseDate: now,
                            });
                        }
                    }
                }
            } catch (emailErr) {
                console.error(
                    "[PUT /api/preventive/[id]] Invio email preventivo aggiornato fallito:",
                    emailErr
                );
            }
        }

        // Se il preventivo viene chiuso (accepted / rejected) o autoFollowup viene disattivato,
        // annulla eventuali solleciti pendenti
        if (
            updated.status === "accepted" ||
            updated.status === "rejected" ||
            updated.autoFollowup === false
        ) {
            await db
                .update(reminder)
                .set({ status: "cancelled" })
                .where(
                    and(
                        eq(reminder.preventiveId, preventiveId),
                        eq(reminder.status, "pending")
                    )
                );

            // Se il preventivo è accettato, assicurati che la commessa esista
            if (updated.status === "accepted") {
                const [existingCommessa] = await db
                    .select()
                    .from(commessa)
                    .where(eq(commessa.preventiveId, preventiveId));

                if (!existingCommessa) {
                    const commessaCode = await generateCommessaCode();
                    await db.insert(commessa).values({
                        code: commessaCode,
                        preventiveId,
                        phase: "rilievo",
                        notes: `Commessa creata per il preventivo ${updated.quoteNumber}`,
                    });
                }
            }
        } else if (updated.autoFollowup && updated.status === "sent") {
            // Se autoFollowup viene attivato su un preventivo già inviato, pianifica il reminder se non esiste
            const [lastEmail] = await db
                .select()
                .from(email)
                .where(eq(email.preventiveId, preventiveId));
            const [cust] = await db
                .select()
                .from(customer)
                .where(eq(customer.id, updated.customerId));

            if (lastEmail && cust) {
                await scheduleAutoFollowupReminder({
                    preventiveId: updated.id,
                    emailId: lastEmail.id,
                    commercialId: updated.commercialId,
                    quoteNumber: updated.quoteNumber,
                    customerName: cust.name,
                    followupDays: updated.followupDays,
                    baseDate: updated.sentAt
                        ? new Date(updated.sentAt)
                        : new Date(updated.createdAt),
                });
            }

            await processDueFollowups();
        }

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update preventive" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        if (authCtx.role === "sales") {
            const [existing] = await db
                .select({ commercialId: preventive.commercialId })
                .from(preventive)
                .where(eq(preventive.id, preventiveId));
            if (!existing) {
                return NextResponse.json({ error: "preventive not found" }, { status: 404 });
            }
            if (existing.commercialId !== authCtx.userId) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }
        }

        await db.delete(reminder).where(eq(reminder.preventiveId, preventiveId));
        await db.delete(email).where(eq(email.preventiveId, preventiveId));

        const deletedpreventive = await db
            .delete(preventive)
            .where(eq(preventive.id, preventiveId))
            .returning();

        if (deletedpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "preventive deleted successfully" }, { status: 200 });
    } catch {
        return NextResponse.json({ error: "Failed to delete preventive" }, { status: 500 });
    }
}
