import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateCommercialSchema } from "@/schemas/commercial";
import { user } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json({ error: "Commercial ID is required" }, { status: 400 });
        }

        const foundCommercial = await db
            .select()
            .from(user)
            .where(eq(user.id, id));

        if (foundCommercial.length === 0) {
            return NextResponse.json({ error: "Commercial not found" }, { status: 404 });
        }

        return NextResponse.json(foundCommercial[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch commercial" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json({ error: "Commercial ID is required" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateCommercialSchema.parse(body);

        const updatedCommercial = await db
            .update(user)
            .set(validatedData)
            .where(eq(user.id, id))
            .returning();

        if (updatedCommercial.length === 0) {
            return NextResponse.json({ error: "Commercial not found" }, { status: 404 });
        }

        return NextResponse.json(updatedCommercial[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update commercial" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json({ error: "Commercial ID is required" }, { status: 400 });
        }

        const deletedCommercial = await db
            .delete(user)
            .where(eq(user.id, id))
            .returning();

        if (deletedCommercial.length === 0) {
            return NextResponse.json({ error: "Commercial not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Commercial deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete commercial" }, { status: 500 });
    }
}
