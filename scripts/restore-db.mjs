import "dotenv/config";
import fs from "node:fs";
import pg from "pg";

const { Pool } = pg;

const filePath = process.argv[2];
const confirmed = process.argv.includes("--confirm");

if (!filePath) {
  console.error("Uso: npm run db:restore -- backups/backup-file.json --confirm");
  process.exit(1);
}

if (!confirmed) {
  console.error("Ripristino annullato: aggiungi --confirm.");
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  console.error("Ripristino bloccato in produzione: eseguire solo in ambiente controllato.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("Errore: DATABASE_URL non trovata nel file .env");
  process.exit(1);
}

if (!fs.existsSync(filePath)) {
  console.error(`Backup non trovato: ${filePath}`);
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const insertOrder = [
  "user",
  "account",
  "session",
  "verification",
  "customer",
  "preventive",
  "service",
  "email",
  "reminder",
];

const deleteOrder = [
  "reminder",
  "email",
  "service",
  "preventive",
  "customer",
  "verification",
  "session",
  "account",
  "user",
];

async function restoreDatabase() {
  const backup = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!backup.tables || typeof backup.tables !== "object") {
    throw new Error("Formato backup non valido");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const table of deleteOrder) {
      const quotedTable = table === "user" ? '"user"' : table;
      await client.query(`TRUNCATE TABLE ${quotedTable} CASCADE`);
    }

    for (const table of insertOrder) {
      const rows = backup.tables[table];
      if (!Array.isArray(rows)) continue;

      for (const row of rows) {
        const entries = Object.entries(row);
        if (entries.length === 0) continue;

        const columns = entries.map(([column]) =>
          column === "user" ? '"user"' : `"${column.replaceAll('"', '""')}"`
        );
        const values = entries.map(([, value]) =>
          value === undefined ? null : value
        );
        const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
        const quotedTable = table === "user" ? '"user"' : table;

        await client.query(
          `INSERT INTO ${quotedTable} (${columns.join(", ")}) VALUES (${placeholders})`,
          values
        );
      }
    }

    await client.query("COMMIT");
    console.log(`Ripristino completato da: ${filePath}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

restoreDatabase().catch((error) => {
  console.error("Errore durante il ripristino:", error);
  process.exitCode = 1;
});
