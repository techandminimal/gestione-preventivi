import { pool } from "@/lib/db";



//  genera numeri del tipo INF-AAAA-NNN leggendo il progressivo dal database.
export async function generatePreventiveQuoteNumber(
  year = new Date().getFullYear()
): Promise<string> {
  const prefix = `INF-${year}-`;
  const result = await pool.query(
    `SELECT COALESCE(MAX(NULLIF(regexp_replace(quote_number, '^INF-[0-9]{4}-', ''), '')::integer), 0) AS "lastNumber"
     FROM preventive
     WHERE quote_number LIKE $1`,
    [`${prefix}%`]
  );

  const lastNumber = Number(result.rows[0]?.lastNumber ?? 0);
  return `${prefix}${String(lastNumber + 1).padStart(3, "0")}`;
}
