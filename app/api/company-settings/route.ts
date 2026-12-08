import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companySettings } from "@/lib/db/schema";
import { getAuthContext } from "@/lib/security";
import { getCompanyConfig } from "@/lib/company-config";
import { companySettingsSchema } from "@/schemas/company-settings";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [existing] = await db.select().from(companySettings).limit(1);
    if (existing) {
      return NextResponse.json(existing);
    }

    const fallback = getCompanyConfig();
    return NextResponse.json({
      id: 0,
      name: fallback.name,
      claim: fallback.claim,
      category: fallback.category,
      vatNumber: "",
      address: "",
      iban: "",
      email: "",
      phone: "",
      logoUrl: "",
      defaultTaxDeductionRate: 50,
      defaultPaymentTerms: "",
      defaultFollowupDays: 3,
      defaultAutoFollowup: true,
    });
  } catch (error) {
    console.error("Errore GET /api/company-settings:", error);
    return NextResponse.json(
      { error: "Errore nel recupero delle impostazioni aziendali" },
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
    if (authCtx.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = companySettingsSchema.parse(body);

    const [existing] = await db.select().from(companySettings).limit(1);
    if (existing) {
      const [updated] = await db
        .update(companySettings)
        .set({
          name: parsed.name,
          claim: parsed.claim || null,
          category: parsed.category || null,
          vatNumber: parsed.vatNumber || null,
          address: parsed.address || null,
          iban: parsed.iban || null,
          email: parsed.email || null,
          phone: parsed.phone || null,
          logoUrl: parsed.logoUrl || null,
          defaultTaxDeductionRate: parsed.defaultTaxDeductionRate,
          defaultPaymentTerms: parsed.defaultPaymentTerms || null,
          defaultFollowupDays: parsed.defaultFollowupDays,
          defaultAutoFollowup: parsed.defaultAutoFollowup,
        })
        .where(eq(companySettings.id, existing.id))
        .returning();
      return NextResponse.json(updated);
    }

    const [created] = await db
      .insert(companySettings)
      .values({
        name: parsed.name,
        claim: parsed.claim || null,
        category: parsed.category || null,
        vatNumber: parsed.vatNumber || null,
        address: parsed.address || null,
        iban: parsed.iban || null,
        email: parsed.email || null,
        phone: parsed.phone || null,
        logoUrl: parsed.logoUrl || null,
        defaultTaxDeductionRate: parsed.defaultTaxDeductionRate,
        defaultPaymentTerms: parsed.defaultPaymentTerms || null,
        defaultFollowupDays: parsed.defaultFollowupDays,
        defaultAutoFollowup: parsed.defaultAutoFollowup,
      })
      .returning();

    return NextResponse.json(created);
  } catch (error) {
    console.error("Errore PUT /api/company-settings:", error);
    return NextResponse.json(
      { error: "Errore nel salvataggio delle impostazioni aziendali" },
      { status: 500 }
    );
  }
}
