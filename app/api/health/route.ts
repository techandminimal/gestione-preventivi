import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        status: "ok",
        database: "ok",
        timestamp,
        uptimeSeconds: Math.floor(process.uptime()),
      },
      { status: 200 }
    );
  } catch (error) {
    logger.error("Health check failed: database unreachable", error, {
      route: "/api/health",
    });

    return NextResponse.json(
      {
        status: "degraded",
        database: "error",
        timestamp,
      },
      { status: 503 }
    );
  }
}
