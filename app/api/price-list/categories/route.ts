import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceListCategory, priceListItem } from "@/lib/db/schema";
import { getAuthContext } from "@/lib/security";
import {
  createPriceListCategorySchema,
  renamePriceListCategorySchema,
} from "@/schemas/price-list";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const categories = await db
      .select()
      .from(priceListCategory)
      .orderBy(asc(priceListCategory.name));

    return NextResponse.json(categories);
  } catch (error) {
    console.error("GET /api/price-list/categories error:", error);
    return NextResponse.json(
      { error: "Errore nel recupero delle categorie" },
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
    const { name } = createPriceListCategorySchema.parse(body);

    const [existing] = await db
      .select()
      .from(priceListCategory)
      .where(eq(priceListCategory.name, name));

    if (existing) {
      return NextResponse.json(existing, { status: 200 });
    }

    const [created] = await db
      .insert(priceListCategory)
      .values({ name })
      .returning();

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Dati non validi", details: error.issues },
        { status: 400 }
      );
    }
    console.error("POST /api/price-list/categories error:", error);
    return NextResponse.json(
      { error: "Errore nella creazione della categoria" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { oldName, newName } = renamePriceListCategorySchema.parse(body);

    if (oldName === newName) {
      return NextResponse.json({ name: newName });
    }

    await db
      .update(priceListItem)
      .set({ category: newName })
      .where(eq(priceListItem.category, oldName));

    const [targetExists] = await db
      .select()
      .from(priceListCategory)
      .where(eq(priceListCategory.name, newName));

    if (targetExists) {
      await db
        .delete(priceListCategory)
        .where(eq(priceListCategory.name, oldName));
      return NextResponse.json(targetExists);
    }

    const [updated] = await db
      .update(priceListCategory)
      .set({ name: newName })
      .where(eq(priceListCategory.name, oldName))
      .returning();

    if (!updated) {
      const [created] = await db
        .insert(priceListCategory)
        .values({ name: newName })
        .returning();
      return NextResponse.json(created);
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Dati non validi", details: error.issues },
        { status: 400 }
      );
    }
    console.error("PUT /api/price-list/categories error:", error);
    return NextResponse.json(
      { error: "Errore nella rinomina della categoria" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const name = searchParams.get("name")?.trim();
    if (!name) {
      return NextResponse.json(
        { error: "Nome categoria mancante" },
        { status: 400 }
      );
    }

    await db
      .update(priceListItem)
      .set({ category: "" })
      .where(eq(priceListItem.category, name));

    await db
      .delete(priceListCategory)
      .where(eq(priceListCategory.name, name));

    return NextResponse.json({ deleted: name });
  } catch (error) {
    console.error("DELETE /api/price-list/categories error:", error);
    return NextResponse.json(
      { error: "Errore nell'eliminazione della categoria" },
      { status: 500 }
    );
  }
}
