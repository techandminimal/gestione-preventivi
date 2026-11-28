import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCustomerSchema } from "@/schemas/customer";
import { customer } from "@/lib/db/schema";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createCustomerSchema.parse(body);

        const newCustomer = await db.insert(customer).values(validatedData).returning();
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

