import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createServiceSchema } from "@/schemas/service";
import { service } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validatedData = createServiceSchema.parse(body);

        const newService = await db
            .insert(service)
            .values(validatedData)
            .returning();

        return NextResponse.json(newService[0], { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const preventiveIdParam = searchParams.get("preventiveId");

        if (preventiveIdParam) {
            const preventiveId = Number(preventiveIdParam);
            if (!isNaN(preventiveId)) {
                const services = await db
                    .select()
                    .from(service)
                    .where(eq(service.preventiveId, preventiveId));
                return NextResponse.json(services);
            }
        }

        const services = await db.select().from(service);
        return NextResponse.json(services);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 });
    }
}
