import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createEmailSchema } from "@/schemas/email";
import { email } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createEmailSchema.parse(body);

        const newEmail = await db
            .insert(email)
            .values(validatedData)
            .returning();

        return NextResponse.json(newEmail[0], { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create email" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const preventiveIdParam = searchParams.get("preventiveId");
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
