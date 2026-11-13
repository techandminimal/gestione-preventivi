import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateReminderSchema } from "@/schemas/reminder";
import { reminder } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const reminderId = Number(id);

        if (isNaN(reminderId)) {
            return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
        }

        const foundReminder = await db
            .select()
            .from(reminder)
            .where(eq(reminder.id, reminderId));

        if (foundReminder.length === 0) {
            return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
        }

        return NextResponse.json(foundReminder[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch reminder" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const reminderId = Number(id);

        if (isNaN(reminderId)) {
            return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateReminderSchema.parse(body);

        const updatedReminder = await db
            .update(reminder)
            .set(validatedData)
            .where(eq(reminder.id, reminderId))
            .returning();

        if (updatedReminder.length === 0) {
            return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
        }

        return NextResponse.json(updatedReminder[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update reminder" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const reminderId = Number(id);

        if (isNaN(reminderId)) {
            return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
        }

        const deletedReminder = await db
            .delete(reminder)
            .where(eq(reminder.id, reminderId))
            .returning();

        if (deletedReminder.length === 0) {
            return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Reminder deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete reminder" }, { status: 500 });
    }
}
