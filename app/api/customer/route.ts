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
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
    }
}

export async function GET() {
    try {
        const customers = await db.select().from(customer);
        return NextResponse.json(customers);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch customers" }, { status: 500 });
    }
}

