import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createpreventiveSchema } from "@/schemas/preventive";
import { preventive } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createpreventiveSchema.parse(body);

        const newpreventive = await db
            .insert(preventive)
            .values(validatedData)
            .returning();

        return NextResponse.json(newpreventive[0], { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create preventive" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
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

        if (commercialIdParam) {
            conditions.push(eq(preventive.commercialId, commercialIdParam));
        }

        const preventivi = conditions.length > 0
            ? await db.select().from(preventive).where(and(...conditions))
            : await db.select().from(preventive);

        return NextResponse.json(preventivi);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch preventivi" }, { status: 500 });
    }
}
