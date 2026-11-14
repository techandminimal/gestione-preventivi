import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createReminderSchema } from "@/schemas/reminder";
import { reminder } from "@/lib/db/schema";
import { processDueFollowups } from "@/lib/followup";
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

        let created = newReminder[0];

        if (
            created &&
            created.status === "pending" &&
            new Date(created.scheduledAt).getTime() <= Date.now()
        ) {
            await processDueFollowups();
            const [refreshed] = await db
                .select()
                .from(reminder)
                .where(eq(reminder.id, created.id));
            if (refreshed) {
                created = refreshed;
            }
        }

        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        await processDueFollowups();

        const { searchParams } = new URL(request.url);
        const preventiveIdParam =
            searchParams.get("preventiveId") ?? searchParams.get("preventivoId");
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
