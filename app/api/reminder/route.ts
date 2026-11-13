import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createReminderSchema } from "@/schemas/reminder";
import { reminder } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createReminderSchema.parse(body);

        const newReminder = await db
            .insert(reminder)
            .values(validatedData)
            .returning();

        return NextResponse.json(newReminder[0], { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const preventiveIdParam = searchParams.get("preventiveId");
        const commercialIdParam = searchParams.get("commercialId");
        const statusParam = searchParams.get("status");

        const conditions = [];

        if (preventiveIdParam) {
            const preventiveId = Number(preventiveIdParam);
            if (!isNaN(preventiveId)) {
                conditions.push(eq(reminder.preventiveId, preventiveId));
            }
        }

        if (commercialIdParam) {
            conditions.push(eq(reminder.commercialId, commercialIdParam));
        }

        if (statusParam) {
            conditions.push(eq(reminder.status, statusParam));
        }

        const reminders = conditions.length > 0
            ? await db.select().from(reminder).where(and(...conditions))
            : await db.select().from(reminder);

        return NextResponse.json(reminders);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch reminders" }, { status: 500 });
    }
}
