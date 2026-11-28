import "dotenv/config";
import crypto from "node:crypto";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("Errore: DATABASE_URL non trovata nel file .env");
  process.exit(1);
}

if (process.env.NODE_ENV === "production" || process.env.SEED_ENABLE !== "true") {
  console.error("Errore: seed disabilitato. Imposta SEED_ENABLE=true solo in un ambiente di sviluppo esplicito.");
  process.exit(1);
}

if (!process.env.SEED_ADMIN_PASSWORD) {
  console.error("Errore: configura SEED_ADMIN_PASSWORD prima di eseguire il seed.");
  process.exit(1);
}

if (!process.env.SEED_ADMIN_EMAIL) {
  console.error("Errore: configura SEED_ADMIN_EMAIL prima di eseguire il seed.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const ADMIN_NAME = "Marco Valenti";

const DEMO_CUSTOMERS = [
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
  {
    name: "Ristorante Osteria del Borgo S.r.l.",
    email: "amministrazione@osteriadelborgo.it",
    phone: "+39 06 4129876",
    vatNumber: "IT09234121008",
    address: "Via Prenestina, 310 - 00177 Roma (RM)",
    contactPerson: "Sig. Lorenzo Moretti",
  },
];

function buildPreventivi(customerIdsByEmail, adminId) {
  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  return [
    {
      quoteNumber: "SG-2026-001",
      customerId: customerIdsByEmail.get("marco.rossi@esempio.it"),
      commercialId: adminId,
      status: "accepted",
      modules: [],
      taxDeductionRate: 50,
      objective:
        "Sostituzione completa dei serramenti esistenti con nuovi infissi in PVC ad alta efficienza termoacustica, installazione avvolgibili motorizzati, zanzariere plissettate e smaltimento vecchi telai.",
      timeline:
        "Rilievo misure esecutivo in cantiere\nProduzione su misura in 3-4 settimane\nPosa in opera certificata UNI 11673 in 2 giorni lavorativi",
      paymentTerms:
        "30% alla conferma d'ordine, 40% alla consegna dei materiali, 30% a saldo a fine lavori.",
      recipientAddress: "Via Tiburtina, 412 - 00159 Roma (RM)",
      recipientContact: "C.A. Sig. Marco Rossi",
      setupFee: "5800.00",
      installationFee: "1200.00",
      totalAmount: "7000.00",
      createdAt: daysAgo(18),
      sentAt: daysAgo(17),
    },
    {
      quoteNumber: "SG-2026-002",
      customerId: customerIdsByEmail.get("giulia.conti@esempio.it"),
      commercialId: adminId,
      status: "sent",
      setupFee: "8900.00",
      installationFee: "1500.00",
      totalAmount: "10400.00",
      taxDeductionRate: 50,
      objective:
        "Fornitura e posa di infissi in alluminio a taglio termico effetto legno noce e grate di sicurezza apribili classe RC3 per piano terra villa.",
      timeline:
        "Rilievo laser vani e verifica ancoraggi murari\nProduzione infissi e grate su misura (4 settimane)\nPosa qualificata in 3 giorni lavorativi con collaudo finale",
      paymentTerms:
        "30% all'ordine, 40% all'inizio posa, 30% al collaudo e consegna certificazioni.",
      recipientAddress: "Via Ugo Ojetti, 94 - 00137 Roma (RM)",
      recipientContact: "C.A. Dott.ssa Giulia Conti",
      modules: [],
      createdAt: daysAgo(7),
      sentAt: daysAgo(6),
    },
    {
      quoteNumber: "SG-2026-003",
      customerId: customerIdsByEmail.get("info@studiobianchiroma.it"),
      commercialId: adminId,
      status: "accepted",
      setupFee: "12400.00",
      installationFee: "2100.00",
      totalAmount: "14500.00",
      taxDeductionRate: 0,
      objective:
        "Riqualificazione serramenti interni ed esterni per ristrutturazione uffici Studio Tecnico con abbattimento acustico certificato.",
      timeline:
        "Conferma esecutivi di cantiere con Direzione Lavori\nProduzione serramenti acustici (4 settimane)\nInstallazione programmata nel weekend per continuità operativa",
      paymentTerms: "30% acconto, 70% bonifico 30 gg d.f.f.m.",
      recipientAddress: "Via Nomentana, 185 - 00161 Roma (RM)",
      recipientContact: "C.A. Arch. Elena Bianchi",
      modules: [],
      createdAt: daysAgo(12),
      sentAt: daysAgo(11),
    },
    {
      quoteNumber: "SG-2026-004",
      customerId: customerIdsByEmail.get("amm.ferrari@condominiroma.it"),
      commercialId: adminId,
      status: "sent",
      setupFee: "4200.00",
      installationFee: "850.00",
      totalAmount: "5050.00",
      taxDeductionRate: 50,
      objective:
        "Sostituzione portone d'ingresso condominiale e realizzazione casellario postale integrato in alluminio anodizzato bronzo.",
      timeline:
        "Sopralluogo con consiglieri condominiali\nRealizzazione su misura (3 settimane)\nPosa in giornata con consegna nuove chiavi ai condomini",
      paymentTerms: "40% alla delibera e ordine, 60% a collaudo avvenuto.",
      recipientAddress: "Via dei Castani, 48 - 00172 Roma (RM)",
      recipientContact: "C.A. Amm. Rag. Paolo Ferrari",
      modules: [],
      createdAt: daysAgo(4),
      sentAt: daysAgo(3),
    },
    {
      quoteNumber: "SG-2026-005",
      customerId: customerIdsByEmail.get("amministrazione@osteriadelborgo.it"),
      commercialId: adminId,
      status: "draft",
      setupFee: "3600.00",
      installationFee: "600.00",
      totalAmount: "4200.00",
      taxDeductionRate: 0,
      objective:
        "Fornitura vetrine esterne con apertura a libro per ampliamento dehor stagionale e zanzariere plissettate.",
      timeline:
        "Verifica misure definitive\nProduzione in 3 settimane\nMontaggio in 1 giornata di chiusura settimanale",
      paymentTerms: "50% alla conferma d'ordine, 50% a fine posa.",
      recipientAddress: "Via Prenestina, 310 - 00177 Roma (RM)",
      recipientContact: "C.A. Sig. Lorenzo Moretti",
      modules: [],
      createdAt: daysAgo(1),
      sentAt: null,
    },
    {
      quoteNumber: "SG-2026-006",
      customerId: customerIdsByEmail.get("marco.rossi@esempio.it"),
      commercialId: adminId,
      status: "rejected",
      setupFee: "2100.00",
      installationFee: "400.00",
      totalAmount: "2500.00",
      taxDeductionRate: 50,
      objective:
        "Installazione persiane blindate in acciaio verniciato verde bosco per finestre piano rialzato.",
      timeline:
        "Rilievo misure\nProduzione 3 settimane\nInstallazione in 1 giorno lavorativo",
      paymentTerms: "30% acconto, 70% a saldo.",
      recipientAddress: "Via Tiburtina, 412 - 00159 Roma (RM)",
      recipientContact: "C.A. Sig. Marco Rossi",
      modules: [],
      createdAt: daysAgo(25),
      sentAt: daysAgo(24),
    },
  ];
}

async function seed() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Utente Admin (compatibile con Better Auth)
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    const existingUser = await client.query(
      `SELECT id FROM "user" WHERE email = $1`,
      [ADMIN_EMAIL]
    );

    let adminId;
    if (existingUser.rows.length > 0) {
      adminId = existingUser.rows[0].id;
      await client.query(
        `UPDATE "user" SET name = $1, role = 'admin', is_active = true, email_verified = true WHERE id = $2`,
        [ADMIN_NAME, adminId]
      );
      await client.query(
        `UPDATE "account" SET password = $1 WHERE user_id = $2 AND provider_id = 'credential'`,
        [passwordHash, adminId]
      );
    } else {
      adminId = crypto.randomUUID();
      await client.query(
        `INSERT INTO "user" (id, name, email, email_verified, role, is_active)
         VALUES ($1, $2, $3, true, 'admin', true)`,
        [adminId, ADMIN_NAME, ADMIN_EMAIL]
      );
      await client.query(
        `INSERT INTO "account" (id, account_id, provider_id, user_id, password)
         VALUES ($1, $2, 'credential', $3, $4)`,
        [crypto.randomUUID(), adminId, adminId, passwordHash]
      );
    }

    // 2. Clienti fittizi
    const customerIdsByEmail = new Map();
    for (const c of DEMO_CUSTOMERS) {
      const res = await client.query(
        `INSERT INTO customer (name, email, phone, vat_number, address, contact_person)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           phone = EXCLUDED.phone,
           vat_number = EXCLUDED.vat_number,
           address = EXCLUDED.address,
           contact_person = EXCLUDED.contact_person
         RETURNING id`,
        [c.name, c.email, c.phone, c.vatNumber, c.address, c.contactPerson]
      );
      customerIdsByEmail.set(c.email, res.rows[0].id);
    }

    // 3. Preventivi fittizi
    const preventivi = buildPreventivi(customerIdsByEmail, adminId);
    for (const p of preventivi) {
      await client.query(
        `INSERT INTO preventive (
           quote_number, customer_id, commercial_id, status,
           total_amount, setup_fee, installation_fee, monthly_fee,
           tax_deduction_rate, payment_terms, company_name, company_claim,
           recipient_address, recipient_contact, objective, timeline,
           modules, created_at, sent_at
         )
         VALUES (
           $1, $2, $3, $4,
           $5, $6, $7, '0.00',
           $8, $9, 'Aura Serramenti S.r.l.', 'Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura',
           $10, $11, $12, $13,
           $14::jsonb, $15, $16
         )
         ON CONFLICT (quote_number) DO NOTHING`,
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
          p.createdAt,
          p.sentAt,
        ]
      );
    }

    await client.query("COMMIT");

    console.log("Seed completato con successo.");
    console.log("-----------------------------------------");
    console.log(`Admin Email:    ${ADMIN_EMAIL}`);
    console.log(`Admin Password: ${ADMIN_PASSWORD}`);
    console.log(`Clienti inseriti/aggiornati: ${DEMO_CUSTOMERS.length}`);
    console.log(`Preventivi demo elaborati:   ${preventivi.length}`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Errore durante il seed:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
