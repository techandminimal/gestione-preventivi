import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { processDueFollowups } from "@/lib/followup";

async function isAuthorizedCronOrUser(request: NextRequest): Promise<boolean> {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");

    // 1. Se è configurato CRON_SECRET, accetta la chiamata da Vercel Cron / scheduler esterno
    if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
        return true;
    }

    // 2. Se non è impostato CRON_SECRET ma arriva l'header di Vercel Cron in produzione
    if (!cronSecret && request.headers.get("x-vercel-cron") === "1") {
        return true;
    }

    // 3. Altrimenti richiede una sessione utente autenticata
    const session = await auth.api.getSession({ headers: await headers() });
    return Boolean(session);
}

export async function GET(request: NextRequest) {
    try {
        if (!(await isAuthorizedCronOrUser(request))) {
            return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
        }

        const result = await processDueFollowups();
        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error("[GET /api/reminder/process] Error:", error);
        return NextResponse.json(
            { error: "Failed to process due follow-ups" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        if (!(await isAuthorizedCronOrUser(request))) {
            return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
        }

        const result = await processDueFollowups();
        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error("[POST /api/reminder/process] Error:", error);
        return NextResponse.json(
            { error: "Failed to process due follow-ups" },
            { status: 500 }
        );
    }
}
