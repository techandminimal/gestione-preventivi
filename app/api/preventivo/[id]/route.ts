import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updatePreventivoSchema } from "@/schemas/preventivo";
import { preventivo } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventivoId = Number(id);

        if (isNaN(preventivoId)) {
            return NextResponse.json({ error: "Invalid preventivo ID" }, { status: 400 });
        }

        const foundPreventivo = await db
            .select()
            .from(preventivo)
            .where(eq(preventivo.id, preventivoId));

        if (foundPreventivo.length === 0) {
            return NextResponse.json({ error: "Preventivo not found" }, { status: 404 });
        }

        return NextResponse.json(foundPreventivo[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch preventivo" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventivoId = Number(id);

        if (isNaN(preventivoId)) {
            return NextResponse.json({ error: "Invalid preventivo ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updatePreventivoSchema.parse(body);

        const updatedPreventivo = await db
            .update(preventivo)
            .set(validatedData)
            .where(eq(preventivo.id, preventivoId))
            .returning();

        if (updatedPreventivo.length === 0) {
            return NextResponse.json({ error: "Preventivo not found" }, { status: 404 });
        }

        return NextResponse.json(updatedPreventivo[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update preventivo" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventivoId = Number(id);

        if (isNaN(preventivoId)) {
            return NextResponse.json({ error: "Invalid preventivo ID" }, { status: 400 });
        }

        const deletedPreventivo = await db
            .delete(preventivo)
            .where(eq(preventivo.id, preventivoId))
            .returning();

        if (deletedPreventivo.length === 0) {
            return NextResponse.json({ error: "Preventivo not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Preventivo deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete preventivo" }, { status: 500 });
    }
}
