import "dotenv/config";
import crypto from "node:crypto";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("Errore: DATABASE_URL non trovata nel file .env");
  process.exit(1);
}

if (process.env.NODE_ENV === "production" || process.env.SEED_ENABLE !== "true") {
  console.error("Errore: reset disabilitato. Imposta SEED_ENABLE=true solo in un ambiente di sviluppo esplicito.");
  process.exit(1);
}

if (!process.env.SEED_ADMIN_PASSWORD) {
  console.error("Errore: configura SEED_ADMIN_PASSWORD prima di eseguire il reset.");
  process.exit(1);
}

if (!process.env.SEED_ADMIN_EMAIL) {
  console.error("Errore: configura SEED_ADMIN_EMAIL prima di eseguire il reset.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const ADMIN_NAME = "Marco Valenti";

async function resetAndSeed() {
  const client = await pool.connect();

  try {
    console.log("Inizio svuotamento e ripristino database...");
    await client.query("BEGIN");

    // Svuota in ordine per rispettare le foreign keys
    await client.query(`
      TRUNCATE TABLE 
        reminder,
        email,
        preventive,
        customer,
        session,
        account,
        verification,
        "user"
      CASCADE;
    `);

    console.log("Tabelle svuotate con successo.");

    // Creazione utente con hash di Better Auth
    const { hashPassword } = await import("better-auth/crypto");
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    const adminId = crypto.randomUUID();
    const now = new Date();

    await client.query(
      `INSERT INTO "user" (id, name, email, email_verified, role, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, true, 'admin', true, $4, $4)`,
      [adminId, ADMIN_NAME, ADMIN_EMAIL, now]
    );

    await client.query(
      `INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
       VALUES ($1, $2, 'credential', $3, $4, $5, $5)`,
      [crypto.randomUUID(), adminId, adminId, passwordHash, now]
    );

    console.log("Utente admin creato con successo.");

    // Clienti demo
    const customers = [
      {
        name: "Famiglia Rossi — Appartamento Tiburtina",
        email: "marco.rossi@esempio.it",
        phone: "+39 339 4821903",
        vatNumber: "RSSMRC78M12H501K",
        address: "Via Tiburtina, 412 - 00159 Roma (RM)",
        contactPerson: "Sig. Marco Rossi",
      },
      {
        name: "Studio Tecnico Arch. Bianchi & Associati",
        email: "info@studiobianchiroma.it",
        phone: "+39 06 8923410",
        vatNumber: "IT11849201004",
        address: "Via Nomentana, 185 - 00161 Roma (RM)",
        contactPerson: "Arch. Elena Bianchi",
      },
      {
        name: "Condominio Via dei Castani 48",
        email: "amm.ferrari@condominiroma.it",
        phone: "+39 06 2309811",
        vatNumber: "97412890582",
        address: "Via dei Castani, 48 - 00172 Roma (RM)",
        contactPerson: "Amm. Rag. Paolo Ferrari",
      },
      {
        name: "Dott.ssa Giulia Conti — Villa Talenti",
        email: "giulia.conti@esempio.it",
        phone: "+39 347 9012345",
        vatNumber: "CNTGLI82D45H501Z",
        address: "Via Ugo Ojetti, 94 - 00137 Roma (RM)",
        contactPerson: "Dott.ssa Giulia Conti",
      },
    ];

    const customerIds = [];
    for (const c of customers) {
      const res = await client.query(
        `INSERT INTO customer (name, email, phone, vat_number, address, contact_person, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [c.name, c.email, c.phone, c.vatNumber, c.address, c.contactPerson, now]
      );
      customerIds.push(res.rows[0].id);
    }

    // Preventivi demo
    const preventivi = [
      {
        quoteNumber: "SG-2026-001",
        customerId: customerIds[0],
        commercialId: adminId,
        status: "accepted",
        totalAmount: "4500.00",
        setupFee: "3500.00",
        installationFee: "1000.00",
        taxDeductionRate: 50,
        paymentTerms: "30% acconto, 40% consegna, 30% fine posa",
        recipientAddress: "Via Tiburtina, 412 - 00159 Roma (RM)",
        recipientContact: "Sig. Marco Rossi",
        objective: "Sostituzione integrale serramenti ad alta efficienza termoacustica",
        timeline: "Rilievo misure esecutivo (settimana 1)\nProduzione in stabilimento (3 settimane)\nPosa qualificata UNI 11673 e smaltimento vecchi infissi",
        modules: [],
        followupDays: 3,
        autoFollowup: true,
      },
      {
        quoteNumber: "SG-2026-002",
        customerId: customerIds[1],
        commercialId: adminId,
        status: "sent",
        totalAmount: "7800.00",
        setupFee: "6200.00",
        installationFee: "1600.00",
        taxDeductionRate: 50,
        paymentTerms: "30% acconto, 70% a saldo fine lavori",
        recipientAddress: "Via Nomentana, 185 - 00161 Roma (RM)",
        recipientContact: "Arch. Elena Bianchi",
        objective: "Fornitura e posa serramenti profilo minimale per studio professionale",
        timeline: "Rilievo esecutivo\nProduzione 4 settimane\nPosa certificata",
        modules: [],
        followupDays: 3,
        autoFollowup: true,
      },
      {
        quoteNumber: "SG-2026-003",
        customerId: customerIds[2],
        commercialId: adminId,
        status: "sent",
        totalAmount: "3200.00",
        setupFee: "2600.00",
        installationFee: "600.00",
        taxDeductionRate: 50,
        paymentTerms: "Bonifico bancario 30 gg d.f.",
        recipientAddress: "Via dei Castani, 48 - 00172 Roma (RM)",
        recipientContact: "Amm. Rag. Paolo Ferrari",
        objective: "Sostituzione portoncino d'ingresso condominiale e specchiature fisse",
        timeline: "Conferma ordine -> Consegna 20 gg",
        modules: [],
        followupDays: 0,
        autoFollowup: true,
      },
    ];

    for (const p of preventivi) {
      await client.query(
        `INSERT INTO preventive (
           quote_number, customer_id, commercial_id, status,
           total_amount, setup_fee, installation_fee, monthly_fee,
           tax_deduction_rate, payment_terms, company_name, company_claim,
           recipient_address, recipient_contact, objective, timeline,
           modules, followup_days, auto_followup, created_at, sent_at
         )
         VALUES (
           $1, $2, $3, $4,
           $5, $6, $7, '0.00',
           $8, $9, 'Aura Serramenti S.r.l.', 'Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura',
           $10, $11, $12, $13,
           $14::jsonb, $15, $16, $17, $17
         )`,
        [
          p.quoteNumber,
          p.customerId,
          p.commercialId,
          p.status,
          p.totalAmount,
          p.setupFee,
          p.installationFee,
          p.taxDeductionRate,
          p.paymentTerms,
          p.recipientAddress,
          p.recipientContact,
          p.objective,
          p.timeline,
          JSON.stringify(p.modules),
          p.followupDays,
          p.autoFollowup,
          now,
        ]
      );
    }

    await client.query("COMMIT");

    console.log("==================================================");
    console.log(" DATABASE RESETTATO E POPOLATO CON SUCCESSO! ");
    console.log("==================================================");
    console.log(`URL Login:     /login`);
    console.log(`Email:         ${ADMIN_EMAIL}`);
    console.log(`Password:      ${ADMIN_PASSWORD}`);
    console.log(`Clienti:       ${customers.length}`);
    console.log(`Preventivi:    ${preventivi.length}`);
    console.log("==================================================");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Errore durante il reset del DB:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

resetAndSeed();
