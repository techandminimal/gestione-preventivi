import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceListCategory, priceListItem } from "@/lib/db/schema";
import { createPriceListItemSchema } from "@/schemas/price-list";
import { getAuthContext } from "@/lib/security";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

export async function GET(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category");
    const activeOnly = searchParams.get("activeOnly") === "true";

    const conditions = [];
    if (categoryParam) {
      conditions.push(eq(priceListItem.category, categoryParam));
    }
    if (activeOnly) {
      conditions.push(eq(priceListItem.isActive, true));
    }

    const items =
      conditions.length > 0
        ? await db
            .select()
            .from(priceListItem)
            .where(and(...conditions))
            .orderBy(asc(priceListItem.category), asc(priceListItem.name))
        : await db
            .select()
            .from(priceListItem)
            .orderBy(asc(priceListItem.category), asc(priceListItem.name));

    return NextResponse.json(items, { status: 200 });
  } catch (error) {
    console.error("[GET /api/price-list] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento del listino prezzi" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createPriceListItemSchema.parse(body);

    const [created] = await db
      .insert(priceListItem)
      .values({
        ...validatedData,
        unitPrice: validatedData.unitPrice.toFixed(2),
      })
      .returning();

    if (created.category) {
      await db
        .insert(priceListCategory)
        .values({ name: created.category })
        .onConflictDoNothing();
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[POST /api/price-list] Error:", error);
    return NextResponse.json(
      { error: "Errore nella creazione della voce di listino" },
      { status: 500 }
    );
  }
}
