import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceListCategory, priceListItem } from "@/lib/db/schema";
import { updatePriceListItemSchema } from "@/schemas/price-list";
import { getAuthContext } from "@/lib/security";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { RouteContext } from "@/types/api";

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const itemId = Number(id);
    if (isNaN(itemId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    const body = await request.json();
    const validatedData = updatePriceListItemSchema.parse(body);

    const { unitPrice, ...restData } = validatedData;

    const [updated] = await db
      .update(priceListItem)
      .set({
        ...restData,
        ...(unitPrice !== undefined ? { unitPrice: unitPrice.toFixed(2) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(priceListItem.id, itemId))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Voce di listino non trovata" },
        { status: 404 }
      );
    }

    if (validatedData.category) {
      await db
        .insert(priceListCategory)
        .values({ name: validatedData.category })
        .onConflictDoNothing();
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/price-list/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore nell'aggiornamento della voce di listino" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const itemId = Number(id);
    if (isNaN(itemId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(priceListItem)
      .where(eq(priceListItem.id, itemId))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Voce di listino non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Voce di listino eliminata" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/price-list/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore nell'eliminazione della voce di listino" },
      { status: 500 }
    );
  }
}
