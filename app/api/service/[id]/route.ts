import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateServiceSchema } from "@/schemas/service";
import { service } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const serviceId = Number(id);

        if (isNaN(serviceId)) {
            return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
        }

        const foundService = await db
            .select()
            .from(service)
            .where(eq(service.id, serviceId));

        if (foundService.length === 0) {
            return NextResponse.json({ error: "Service not found" }, { status: 404 });
        }

        return NextResponse.json(foundService[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch service" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const serviceId = Number(id);

        if (isNaN(serviceId)) {
            return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateServiceSchema.parse(body);

        const updatedService = await db
            .update(service)
            .set(validatedData)
            .where(eq(service.id, serviceId))
            .returning();

        if (updatedService.length === 0) {
            return NextResponse.json({ error: "Service not found" }, { status: 404 });
        }

        return NextResponse.json(updatedService[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const serviceId = Number(id);

        if (isNaN(serviceId)) {
            return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
        }

        const deletedService = await db
            .delete(service)
            .where(eq(service.id, serviceId))
            .returning();

        if (deletedService.length === 0) {
            return NextResponse.json({ error: "Service not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Service deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete service" }, { status: 500 });
    }
}
