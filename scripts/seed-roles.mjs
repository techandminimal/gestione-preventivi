import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL non configurata nel file .env");
  process.exit(1);
}

const DEMO_PASSWORD = "Password123!";

const DEMO_USERS = [
  {
    name: "Mario Admin",
    email: "admin@test.it",
    role: "admin",
  },
  {
    name: "Luca Commerciale",
    email: "commerciale@test.it",
    role: "sales",
  },
  {
    name: "Marco Tecnico",
    email: "tecnico@test.it",
    role: "technician",
  },
];

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const hashedPassword = await hashPassword(DEMO_PASSWORD);

  try {
    for (const u of DEMO_USERS) {
      const existing = await pool.query(
        'SELECT id FROM "user" WHERE email = $1',
        [u.email]
      );

      let userId;
      if (existing.rows.length > 0) {
        userId = existing.rows[0].id;
        await pool.query(
          'UPDATE "user" SET name = $1, role = $2, is_active = true, email_verified = true WHERE id = $3',
          [u.name, u.role, userId]
        );
      } else {
        userId = randomUUID();
        await pool.query(
          'INSERT INTO "user" (id, name, email, email_verified, role, is_active) VALUES ($1, $2, $3, true, $4, true)',
          [userId, u.name, u.email, u.role]
        );
      }

      const existingAccount = await pool.query(
        'SELECT id FROM "account" WHERE user_id = $1 AND provider_id = $2',
        [userId, "credential"]
      );

      if (existingAccount.rows.length > 0) {
        await pool.query(
          'UPDATE "account" SET password = $1 WHERE id = $2',
          [hashedPassword, existingAccount.rows[0].id]
        );
      } else {
        await pool.query(
          'INSERT INTO "account" (id, account_id, provider_id, user_id, password) VALUES ($1, $2, $3, $4, $5)',
          [randomUUID(), userId, "credential", userId, hashedPassword]
        );
      }

      console.log(`Utente pronto: ${u.email} (${u.role})`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Errore durante la creazione degli utenti:", err);
  process.exit(1);
});
