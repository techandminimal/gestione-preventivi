import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("Errore: DATABASE_URL non trovata nel file .env");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const tables = [
  "user",
  "session",
  "account",
  "verification",
  "customer",
  "preventive",
  "service",
  "email",
  "reminder",
];

async function backupDatabase() {
  const client = await pool.connect();

  try {
    const backup = {
      createdAt: new Date().toISOString(),
      tables: {},
    };

    for (const table of tables) {
      const quotedTable = table === "user" ? '"user"' : table;
      const result = await client.query(`SELECT * FROM ${quotedTable}`);
      backup.tables[table] = result.rows;
    }

    const backupDirectory = path.join(process.cwd(), "backups");
    fs.mkdirSync(backupDirectory, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = `backup-${timestamp}.json`;
    const filePath = path.join(backupDirectory, fileName);
    fs.writeFileSync(filePath, JSON.stringify(backup, null, 2), "utf8");

    console.log(`Backup completato: ${filePath}`);
  } finally {
    client.release();
    await pool.end();
  }
}

backupDatabase().catch((error) => {
  console.error("Errore durante il backup:", error);
  process.exitCode = 1;
});
