import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { updateCustomerSchema } from "@/schemas/customer";
import { customer } from "@/lib/db/schema";
import { z } from "zod";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
        }

        const foundCustomer = await db
            .select()
            .from(customer)
            .where(eq(customer.id, customerId));

        if (foundCustomer.length === 0) {
            return NextResponse.json({ error: "Customer not found" }, { status: 404 });
        }

        return NextResponse.json(foundCustomer[0], { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch customer" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
        }

        const body = await request.json();
        const validatedData = updateCustomerSchema.parse(body);

        const updatedCustomer = await db
            .update(customer)
            .set(validatedData)
            .where(eq(customer.id, customerId))
            .returning();

        if (updatedCustomer.length === 0) {
            return NextResponse.json({ error: "Customer not found" }, { status: 404 });
        }

        return NextResponse.json(updatedCustomer[0], { status: 200 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues }, { status: 400 });
        }
        return NextResponse.json({ error: "Failed to update customer" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    try {
        const { id } = await params;
        const customerId = Number(id);

        if (isNaN(customerId)) {
            return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
        }

        const deletedCustomer = await db
            .delete(customer)
            .where(eq(customer.id, customerId))
            .returning();

        if (deletedCustomer.length === 0) {
            return NextResponse.json({ error: "Customer not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Customer deleted successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete customer" }, { status: 500 });
    }
}
