import "dotenv/config";
import { Pool } from "pg";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL non configurata nel file .env");
  process.exit(1);
}

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    console.log("Pulizia tabelle di business...");
    await pool.query(`
      TRUNCATE TABLE
        payment_record,
        appointment,
        quote_request,
        commessa,
        reminder,
        email,
        service,
        preventive,
        customer,
        price_list_item,
        company_settings,
        commessa_phase
      RESTART IDENTITY CASCADE;
    `);

    const usersRes = await pool.query(
      'SELECT id, email FROM "user" WHERE email IN ($1, $2)',
      ["admin@test.it", "commerciale@test.it"]
    );
    const salesUser =
      usersRes.rows.find((r) => r.email === "commerciale@test.it") ??
      usersRes.rows[0];

    if (!salesUser) {
      throw new Error(
        "Utenti demo non trovati. Esegui prima: node scripts/seed-roles.mjs"
      );
    }

    console.log("Inserimento impostazioni aziendali...");
    await pool.query(
      `INSERT INTO company_settings (name, claim, category, vat_number, address, iban, email, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        "Tech & Minimal Impianti S.r.l.",
        "Soluzioni tecniche su misura per casa e azienda",
        "Impiantistica & Servizi",
        "IT09876543210",
        "Via Milano 42, 20121 Milano (MI)",
        "IT60X0542811101000000123456",
        "info@techandminimal.it",
        "+39 02 94751234",
      ]
    );

    console.log("Inserimento listino prezzi...");
    await pool.query(
      `INSERT INTO price_list_item (name, description, category, unit_price, unit, is_active) VALUES
       ('Sopralluogo tecnico e rilievo', 'Verifica tecnica in loco con relazione dettagliata', 'Servizi', 90.00, 'cad', true),
       ('Installazione impianto base', 'Posa in opera certificata con collaudo finale', 'Manodopera', 450.00, 'cad', true),
       ('Manutenzione ordinaria annuale', 'Controllo completo e pulizia componenti', 'Servizi', 140.00, 'cad', true),
       ('Fornitura materiale standard', 'Kit componentistica certificata CE', 'Prodotti', 280.00, 'kit', true),
       ('Smaltimento vecchio impianto', 'Rimozione e conferimento a discarica autorizzata', 'Servizi', 120.00, 'cad', true)`
    );

    console.log("Inserimento clienti...");
    const custRes = await pool.query(
      `INSERT INTO customer (name, email, phone, contact_person, address, vat_number) VALUES
       ('Studio Legale Bianchi S.r.l.', 'amministrazione@studiobianchi.it', '+39 02 4455667', 'Avv. Giulia Bianchi', 'Corso Magenta 18, Milano', 'IT01234560151'),
       ('Marco Ferretti', 'm.ferretti@gmail.com', '+39 347 8899001', 'Marco Ferretti', 'Via Garibaldi 7, Monza', NULL),
       ('Ristorante La Pergola S.n.c.', 'info@ristorantelapergola.it', '+39 039 223344', 'Paolo Conti', 'Piazza Duomo 4, Monza', 'IT08765430962'),
       ('Condominio Parco Nord', 'studio@amministrazioniparconord.it', '+39 02 6677889', 'Geom. Davide Riva', 'Viale Fulvio Testi 110, Sesto S.G.', '97543210150')
       RETURNING id, name`
    );

    const [c1, c2, c3, c4] = custRes.rows;

    console.log("Inserimento preventivi...");
    const prevRes = await pool.query(
      `INSERT INTO preventive (quote_number, commercial_id, customer_id, status, total_amount, sent_at, notes) VALUES
       ('PRV-2026-001', $1, $2, 'accepted', 2440.00, NOW() - INTERVAL '12 days', 'Approvato con acconto 40%'),
       ('PRV-2026-002', $1, $3, 'accepted', 1464.00, NOW() - INTERVAL '8 days', 'Intervento urgente'),
       ('PRV-2026-003', $1, $4, 'sent', 3660.00, NOW() - INTERVAL '5 days', 'In attesa conferma titolare'),
       ('PRV-2026-004', $1, $5, 'draft', 976.00, NULL, 'Bozza da completare dopo sopralluogo')
       RETURNING id, quote_number`,
      [salesUser.id, c1.id, c2.id, c3.id, c4.id]
    );

    const [p1, p2] = prevRes.rows;

    console.log("Inserimento commesse...");
    const commRes = await pool.query(
      `INSERT INTO commessa (code, preventive_id, phase, supplier_cost, installation_cost, notes) VALUES
       ('COM-2026-001', $1, 'produzione', 850.00, 350.00, 'Materiale ordinato, consegna prevista venerdì'),
       ('COM-2026-002', $2, 'posa', 420.00, 250.00, 'Squadra assegnata per giovedì mattina')
       RETURNING id`,
      [p1.id, p2.id]
    );

    console.log("Inserimento pagamenti...");
    await pool.query(
      `INSERT INTO payment_record (commessa_id, installment_type, amount_expected, amount_paid, status, due_date, paid_at, payment_method, invoice_reference, notes) VALUES
       ($1, 'acconto', 976.00, 976.00, 'incassato', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE - INTERVAL '5 days', 'bonifico', 'FT-2026/018', 'Acconto 40% Studio Bianchi'),
       ($2, 'saldo', 1464.00, 0.00, 'in_attesa', CURRENT_DATE + INTERVAL '10 days', NULL, 'bonifico', 'FT-2026/021', 'Saldo a fine posa')`,
      [commRes.rows[0].id, commRes.rows[1].id]
    );

    console.log("Inserimento appuntamenti...");
    await pool.query(
      `INSERT INTO appointment (title, type, status, start_date, customer_id, preventive_id, notes) VALUES
       ('Sopralluogo Condominio Parco Nord', 'sopralluogo', 'scheduled', NOW() + INTERVAL '2 hours', $1, NULL, 'Portare misuratore laser'),
       ('Posa in opera Ferretti', 'installazione', 'scheduled', NOW() + INTERVAL '2 days', $2, $3, 'Accesso dal cortile interno')`,
      [c4.id, c2.id, p2.id]
    );

    console.log("Database pulito e popolato con dati demo realistici!");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Errore seed demo:", err);
  process.exit(1);
});
