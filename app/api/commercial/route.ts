import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCommercialSchema } from "@/schemas/commercial";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createCommercialSchema.parse(body);

        const newCommercial = await db
            .insert(user)
            .values({
                id: crypto.randomUUID(),
                ...validatedData,
            })
            .returning();

        return NextResponse.json(newCommercial[0], { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create commercial" }, { status: 500 });
    }
}

export async function GET() {
    try {
        const commercials = await db
            .select()
            .from(user)
            .where(eq(user.role, "sales"));
        return NextResponse.json(commercials);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch commercials" }, { status: 500 });
    }
}
