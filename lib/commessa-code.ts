import { pool } from "@/lib/db";

// genera codici commessa COM-AAAA-NNN; se la query fallisce usa un suffisso casuale, che potrebbe non garantire un progressivo senza collisioni.

export async function generateCommessaCode(
  year = new Date().getFullYear()
): Promise<string> {
  const prefix = `COM-${year}-`;
  try {
    const result = await pool.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(code, '^COM-[0-9]{4}-', ''), '')::integer), 0) AS "lastNumber"
       FROM commessa
       WHERE code LIKE $1`,
      [`${prefix}%`]
    );

    const lastNumber = Number(result.rows[0]?.lastNumber ?? 0);
    return `${prefix}${String(lastNumber + 1).padStart(3, "0")}`;
  } catch {
    const fallbackRandom = Math.floor(100 + Math.random() * 900);
    return `${prefix}${fallbackRandom}`;
  }
}
