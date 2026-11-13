import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateEmailSchema } from "@/schemas/email";
import { email } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const emailId = Number(id);

        if (isNaN(emailId)) {
            return NextResponse.json({ error: "Invalid email ID" }, { status: 400 });
        }

        const foundEmail = await db
            .select()
            .from(email)
            .where(eq(email.id, emailId));

        if (foundEmail.length === 0) {
            return NextResponse.json({ error: "Email not found" }, { status: 404 });
        }

        return NextResponse.json(foundEmail[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch email" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const emailId = Number(id);

        if (isNaN(emailId)) {
            return NextResponse.json({ error: "Invalid email ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateEmailSchema.parse(body);

        const updatedEmail = await db
            .update(email)
            .set(validatedData)
            .where(eq(email.id, emailId))
            .returning();

        if (updatedEmail.length === 0) {
            return NextResponse.json({ error: "Email not found" }, { status: 404 });
        }

        return NextResponse.json(updatedEmail[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update email" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const emailId = Number(id);

        if (isNaN(emailId)) {
            return NextResponse.json({ error: "Invalid email ID" }, { status: 400 });
        }

        const deletedEmail = await db
            .delete(email)
            .where(eq(email.id, emailId))
            .returning();

        if (deletedEmail.length === 0) {
            return NextResponse.json({ error: "Email not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Email deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete email" }, { status: 500 });
    }
}
