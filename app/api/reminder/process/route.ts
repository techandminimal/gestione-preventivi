import { NextResponse, type NextRequest } from "next/server";
import { processDueFollowups } from "@/lib/followup";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

async function isAuthorizedCronOrUser(request: NextRequest): Promise<boolean> {
    return isAuthorizedCronRequest({
        authorization: request.headers.get("authorization"),
        cronSecret: process.env.CRON_SECRET,
        nodeEnv: process.env.NODE_ENV,
    });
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
