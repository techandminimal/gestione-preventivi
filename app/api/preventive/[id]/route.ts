import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updatepreventiveSchema } from "@/schemas/preventive";
import { preventive } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        const foundpreventive = await db
            .select()
            .from(preventive)
            .where(eq(preventive.id, preventiveId));

        if (foundpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        return NextResponse.json(foundpreventive[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch preventive" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updatepreventiveSchema.parse(body);

        const updatedpreventive = await db
            .update(preventive)
            .set(validatedData)
            .where(eq(preventive.id, preventiveId))
            .returning();

        if (updatedpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        return NextResponse.json(updatedpreventive[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update preventive" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const preventiveId = Number(id);

        if (isNaN(preventiveId)) {
            return NextResponse.json({ error: "Invalid preventive ID" }, { status: 400 });
        }

        const deletedpreventive = await db
            .delete(preventive)
            .where(eq(preventive.id, preventiveId))
            .returning();

        if (deletedpreventive.length === 0) {
            return NextResponse.json({ error: "preventive not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "preventive deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete preventive" }, { status: 500 });
    }
}
