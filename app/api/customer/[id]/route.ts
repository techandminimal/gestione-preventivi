import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateCustomerSchema } from "@/schemas/customer";
import { customer, preventive } from "@/lib/db/schema";
import { z } from "zod";
import type { RouteContext } from "@/types/api";
import { getAuthContext } from "@/lib/security";

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
        }

        const foundCustomer = await db
            .select()
            .from(customer)
            .where(eq(customer.id, customerId));

        if (foundCustomer.length === 0) {
            return NextResponse.json({ error: "Customer not found" }, { status: 404 });
        }

        return NextResponse.json(foundCustomer[0], { status: 200 });
    } catch {
        return NextResponse.json({ error: "Failed to fetch customer" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "ID cliente non valido" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateCustomerSchema.parse(body);

        const updatedCustomer = await db
            .update(customer)
            .set(validatedData)
            .where(eq(customer.id, customerId))
            .returning();

        if (updatedCustomer.length === 0) {
            return NextResponse.json({ error: "Cliente non trovato" }, { status: 404 });
        }

        return NextResponse.json(updatedCustomer[0], { status: 200 });
    } catch (error: unknown) {
        if (error instanceof z.ZodError) {
            const firstIssue = error.issues[0]?.message || "Dati inseriti non validi";
            return NextResponse.json({ error: firstIssue }, { status: 400 });
        }
        const databaseError = error as { code?: string; message?: string };
        if (databaseError.code === "23505" || databaseError.message?.includes("customer_email_unique")) {
            return NextResponse.json(
                { error: "Un cliente con questo indirizzo email è già presente in archivio." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Impossibile aggiornare i dati del cliente." }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const authCtx = await getAuthContext();
        if (!authCtx) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "ID cliente non valido" }, { status: 400 });
        }

        // Verifica se ci sono preventivi collegati a questo cliente
        const associatedPreventives = await db
            .select({ id: preventive.id, quoteNumber: preventive.quoteNumber })
            .from(preventive)
            .where(eq(preventive.customerId, customerId));

        if (associatedPreventives.length > 0) {
            return NextResponse.json(
                {
                    error: `Impossibile eliminare il cliente: sono presenti ${associatedPreventives.length} preventivi associati. Elimina prima i preventivi collegati.`
                },
                { status: 409 }
            );
        }

        const deletedCustomer = await db
            .delete(customer)
            .where(eq(customer.id, customerId))
            .returning();

        if (deletedCustomer.length === 0) {
            return NextResponse.json({ error: "Cliente non trovato" }, { status: 404 });
        }

        return NextResponse.json({ message: "Cliente eliminato con successo" }, { status: 200 });
    } catch (error) {
        console.error("[DELETE /api/customer/[id]] Error:", error);
        return NextResponse.json(
            { error: "Errore durante l'eliminazione del cliente. Riprova più tardi." },
            { status: 500 }
        );
    }
}
