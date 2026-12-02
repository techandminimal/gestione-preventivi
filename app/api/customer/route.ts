import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCustomerSchema } from "@/schemas/customer";
import { customer, preventive } from "@/lib/db/schema";
import { eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth-session";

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
        const validatedData = createCustomerSchema.parse(body);

        const newCustomer = await db
            .insert(customer)
            .values({
                ...validatedData,
                commercialId: authCtx.role === "sales" ? authCtx.userId : undefined,
            })
            .returning();
        return NextResponse.json(newCustomer[0], { status: 201 });
    } catch (error: unknown) {
        if (error instanceof z.ZodError) {
            const firstIssue = error.issues[0]?.message || "Dati inseriti non validi";
            return NextResponse.json({ error: firstIssue }, { status: 400 });
        }
        // Gestione duplicato su email univoca (PostgreSQL error code 23505)
        const databaseError = error as { code?: string; message?: string };
        if (databaseError.code === "23505" || databaseError.message?.includes("customer_email_unique")) {
            return NextResponse.json(
                { error: "Un cliente con questo indirizzo email è già presente in archivio." },
                { status: 409 }
            );
        }
        console.error("POST /api/customer error:", error);
        return NextResponse.json(
            { error: "Impossibile salvare il cliente. Verifica i dati inseriti o riprova." },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (authCtx.role === "technician") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        if (authCtx.role === "sales") {
            const ownPreventivi = await db
                .select({ customerId: preventive.customerId })
                .from(preventive)
                .where(eq(preventive.commercialId, authCtx.userId));
            const ownCustomerIds = Array.from(new Set(ownPreventivi.map((p) => p.customerId)));

            const customers =
                ownCustomerIds.length > 0
                    ? await db
                          .select()
                          .from(customer)
                          .where(
                              or(
                                  eq(customer.commercialId, authCtx.userId),
                                  inArray(customer.id, ownCustomerIds)
                              )
                          )
                    : await db
                          .select()
                          .from(customer)
                          .where(eq(customer.commercialId, authCtx.userId));
            return NextResponse.json(customers);
        }

        const customers = await db.select().from(customer);
        return NextResponse.json(customers);
    } catch (error: unknown) {
        console.error("GET /api/customer error:", error);
        return NextResponse.json(
            { error: "Impossibile recuperare i clienti." },
            { status: 500 }
        );
    }
}

