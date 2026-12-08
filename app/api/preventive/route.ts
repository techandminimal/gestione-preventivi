import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createpreventiveSchema } from "@/schemas/preventive";
import { customer, email, preventive } from "@/lib/db/schema";
import { parseSender, sendPreventivoEmail } from "@/lib/email";
import {
    processDueFollowups,
    scheduleAutoFollowupReminder,
} from "@/lib/followup";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { getAuthContext } from "@/lib/security";
import { getCompanyConfig } from "@/lib/company-config";

type DbExecutor = Pick<typeof db, "execute">;

async function generatePreventiveQuoteNumber(
  executor: DbExecutor,
  year = new Date().getFullYear()
): Promise<string> {
  const prefix = `INF-${year}-`;
  await executor.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${prefix}))`);

  const result = await executor.execute(sql`
    SELECT COALESCE(MAX(NULLIF(regexp_replace(quote_number, '^INF-[0-9]{4}-', ''), '')::integer), 0) AS "lastNumber"
    FROM preventive
    WHERE quote_number LIKE ${`${prefix}%`}
  `);

  const rows = (result as { rows?: Array<{ lastNumber?: unknown }> }).rows ?? [];
  const lastNumber = Number(rows[0]?.lastNumber ?? 0);
  return `${prefix}${String(lastNumber + 1).padStart(3, "0")}`;
}

export async function POST(request: Request) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const shouldSendEmail = body?.sendEmail !== false;

        let createdPreventive = await db.transaction(async (tx) => {
            const quoteNumber = await generatePreventiveQuoteNumber(tx);
            const validatedData = createpreventiveSchema.parse({
                ...body,
                quoteNumber,
                ...(authCtx.role === "sales" ? { commercialId: authCtx.userId } : {}),
            });

            const [inserted] = await tx
                .insert(preventive)
                .values(validatedData)
                .returning();

            return inserted;
        });

        if (shouldSendEmail && createdPreventive) {
            try {
                const [foundCustomer] = await db
                    .select()
                    .from(customer)
                    .where(eq(customer.id, createdPreventive.customerId));

                if (foundCustomer?.email) {
                    const sender = parseSender();
                    const companyName =
                        createdPreventive.companyName ||
                        getCompanyConfig().name;
                    const subject = `Preventivo ${createdPreventive.quoteNumber} — ${companyName}`;

                    const emailSent = await sendPreventivoEmail({
                        preventivo: createdPreventive,
                        customer: foundCustomer,
                        recipientEmail: foundCustomer.email,
                        subject,
                        emailType: "initial_quote",
                    });

                    const now = new Date();
                    const [insertedEmail] = await db
                        .insert(email)
                        .values({
                            preventiveId: createdPreventive.id,
                            commercialId: createdPreventive.commercialId,
                            mittente: sender.email,
                            destinatario: foundCustomer.email,
                            object: subject,
                            body: `Invio automatico proposta commerciale ${createdPreventive.quoteNumber} a ${foundCustomer.name} (${foundCustomer.email}).`,
                            emailType: "initial_quote",
                            status: emailSent ? "sent" : "failed",
                            sentAt: emailSent ? now : null,
                        })
                        .returning();

                    if (emailSent) {
                        const [updated] = await db
                            .update(preventive)
                            .set({
                                sentAt: now,
                                ...(createdPreventive.status === "draft"
                                    ? { status: "sent" }
                                    : {}),
                            })
                            .where(eq(preventive.id, createdPreventive.id))
                            .returning();
                        if (updated) {
                            createdPreventive = updated;
                        }

                        if (createdPreventive.autoFollowup && insertedEmail) {
                            await scheduleAutoFollowupReminder({
                                preventiveId: createdPreventive.id,
                                emailId: insertedEmail.id,
                                commercialId: createdPreventive.commercialId,
                                quoteNumber: createdPreventive.quoteNumber,
                                customerName: foundCustomer.name,
                                followupDays: createdPreventive.followupDays,
                                baseDate: now,
                            });

                            if (createdPreventive.followupDays === 0) {
                                await processDueFollowups();
                            }
                        }
                    }
                }
            } catch (emailErr) {
                console.error(
                    "[POST /api/preventive] Invio email preventivo fallito:",
                    emailErr
                );
            }
        }

        return NextResponse.json(createdPreventive, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        console.error("[POST /api/preventive] Error:", error);
        return NextResponse.json({ error: "Failed to create preventive" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Elabora automaticamente eventuali solleciti scaduti senza bloccare il fetch dei preventivi
        try {
            await processDueFollowups();
        } catch (followupError) {
            console.error("[GET /api/preventive] processDueFollowups failed:", followupError);
        }

        const { searchParams } = new URL(request.url);
        const customerIdParam = searchParams.get("customerId");
        const commercialIdParam = searchParams.get("commercialId");

        const conditions = [];

        if (customerIdParam) {
            const customerId = Number(customerIdParam);
            if (!isNaN(customerId)) {
                conditions.push(eq(preventive.customerId, customerId));
            }
        }

        if (authCtx.role === "sales") {
            conditions.push(eq(preventive.commercialId, authCtx.userId));
        } else if (commercialIdParam) {
            conditions.push(eq(preventive.commercialId, commercialIdParam));
        }

        const preventivi = conditions.length > 0
            ? await db.select().from(preventive).where(and(...conditions))
            : await db.select().from(preventive);

        return NextResponse.json(preventivi);
    } catch (error) {
        console.error("[GET /api/preventive] Error:", error);
        return NextResponse.json({ error: "Failed to fetch preventivi" }, { status: 500 });
    }
}
