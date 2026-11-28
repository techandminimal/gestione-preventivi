# Sistema Gestione Preventivi — Infissi & Serramenti

Piattaforma web gestionale progettata per showroom, installatori e aziende di **infissi, grate di sicurezza e serramenti su misura**.
Automatizza l'intero ciclo di vita del preventivo commerciale: dalla creazione del preventivo e calcolo delle detrazioni fiscali (Bonus Casa 50% / Ecobonus 65%), fino all'**invio del PDF via email**, ai **solleciti automatici** e alla **firma elettronica con codice OTP** da smartphone o PC.

---

## 🚀 Come funziona il flusso (passo per passo)

### 1. Anagrafica Clienti (`Clienti`)
- Registrazione dei clienti (privati, condomini o aziende) con nome/ragione sociale, Codice Fiscale o P.IVA, email, telefono, indirizzo del cantiere e referente.
- Quando si seleziona un cliente nella creazione di un preventivo, l'indirizzo del cantiere e il referente vengono precompilati automaticamente.

### 2. Creazione Preventivo e Listino Rapido (`Preventivi`)
- **Calcolo economico e fiscale in tempo reale**:
  - Separa **Fornitura serramenti** e **Posa in opera certificata + smaltimento**.
  - Calcola automaticamente l'IVA agevolata (10% o 22%) e la **Detrazione Fiscale IRPEF (50% o 65% in 10 anni)**, mostrando al cliente il **costo netto reale** dell'intervento.
- **Generazione PDF A4 e Invio Email immediato**:
  - Alla creazione (o modifica con rinvio), il server genera il documento ufficiale in **formato PDF A4** (`Preventivo-INF-YYYY-XXX.pdf`) e lo invia come allegato all'email del cliente tramite **Brevo**.
  - Il corpo dell'email è pulito ed essenziale: contiene un riepilogo sintetico, il PDF allegato e i due pulsanti rapidi **"Conferma e Firma Preventivo"** e **"Rifiuta Proposta"**.

### 3. Firma Elettronica con Codice OTP e Rifiuto (`Conferma Preventivo`)
Quando il cliente clicca sul pulsante nell'email, apre una pagina pubblica dedicata (`/preventivo/[id]/conferma`) protetta da un token crittografico HMAC-SHA256:

- **Se il cliente ACCETTA il preventivo**:
  1. Visualizza il documento completo, inserisce Nome e Cognome, accetta le condizioni di fornitura e **disegna la propria firma** (con il dito su smartphone o con il mouse su PC).
  2. Clicca su **"Invia codice OTP a..."**: il sistema invia un codice numerico a **6 cifre** (valido 15 minuti) alla sua casella email.
  3. Inserisce il codice OTP e clicca su **"Conferma e Firma Contratto"**.
  4. Il sistema salva il **Certificato di Firma Elettronica (FES — Regolamento UE eIDAS n. 910/2014)** contenente:
     - Firma grafica del cliente
     - Esito verifica OTP via email
     - Data e ora esatta (UTC)
     - Indirizzo IP e dispositivo (User-Agent)
     - Impronta crittografica **SHA-256** del preventivo (che garantisce che importi e misure non siano stati alterati dopo la firma)
  5. Lo stato del preventivo passa automaticamente ad **Accettato**, i solleciti vengono annullati e il preventivo viene bloccato da ulteriori modifiche.

- **Se il cliente RIFIUTA il preventivo**:
  - Non serve né firma né OTP: basta un click su **"Conferma Rifiuto"** (con motivazione facoltativa, es. budget o tempistiche). Lo stato passa a **Rifiutato** e i solleciti automatici vengono disattivati.

### 4. Perché serve il Codice OTP?
Nel settore dei serramenti gli ordini sono **su misura** e per importi importanti:
1. **Identificazione certa del firmatario (Valore Probatorio eIDAS)**: un semplice scarabocchio fatto col dito sullo schermo può essere contestato (*"Non l'ho fatto io"*). Il codice OTP a 6 cifre inviato alla casella email del cliente dimostra che chi ha firmato aveva effettivamente accesso alla sua email personale in quel preciso minuto.
2. **Protezione da click o inoltri accidentali**: se il cliente inoltra l'email del preventivo a un familiare o a un tecnico per un parere, nessuno può confermare l'ordine per sbaglio senza avere il codice OTP che arriva solo sull'email del titolare.
3. **Blocco dell'offerta tramite Hash SHA-256**: al momento della convalida OTP viene calcolato l'hash SHA-256 di tutte le righe e dei prezzi del preventivo, stampato sul PDF finale come prova di integrità del documento.

### 5. Solleciti Automatici e Manuali
- **Sollecito Automatico**: per ogni preventivo è possibile impostare dopo quanti giorni inviare un promemoria automatico (default: **3 giorni**). Se il preventivo resta in stato *Inviato*, il sistema invia automaticamente un'email di sollecito con allegato nuovamente il PDF del preventivo e i pulsanti di risposta.
- **Cron Job Giornaliero**: oltre al controllo automatico all'apertura della dashboard, il file `vercel.json` esegue ogni mattina alle 09:00 la rotta `/api/reminder/process` per spedire i solleciti scaduti anche quando nessun operatore apre il gestionale.
- **Sollecito Manuale in 1 click**: nella tabella *Preventivi* è presente il pulsante giallo **`Sollecita`** per inviare istantaneamente un promemoria via email con PDF allegato.

### 6. Controllo Fatturato Mensile (`Fatturato`)
- Calcola **in tempo reale** (dai preventivi reali nel database):
  - **Fatturato Ordini Chiusi** (solo preventivi *Accettati*)
  - **Quota Posa in Opera & Smaltimento**
  - **Valore Medio Commessa**
  - **Trattative in Corso (Pipeline)** e percentuale di conversione (*Win Rate*)
  - **Riepilogo Fatturato Mensile**: tabella mese per mese con preventivi emessi, commesse chiuse, incasso da fornitura serramenti e incasso da posa in opera.

---

## 🛠️ Stack Tecnologico

- **Frontend & Backend**: Next.js 16 (App Router, TypeScript, React 19, Tailwind CSS 4)
- **Database & ORM**: PostgreSQL (Neon Serverless) + Drizzle ORM
- **Autenticazione**: Better Auth (sessioni protette da `proxy.ts`, registrazione pubblica bloccata)
- **Stato Client & Caching**: TanStack React Query v5
- **Generazione PDF Server-Side**: `jspdf` (`lib/pdf-generator.ts`)
- **Servizio Email**: Brevo (supporto doppio trasporto SMTP Relay `nodemailer` + REST API v3 in `lib/email.ts`)

---

## ⚙️ Configurazione e Avvio Locale

### 1. Variabili d'ambiente (`.env`)
Configura il file `.env` nella root del progetto:

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

BETTER_AUTH_SECRET="chiave-segreta-lunga-almeno-32-caratteri"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
AUTH_ENABLED="true"
ALLOW_SIGNUP="false"

# Credenziali Brevo per invio email e PDF
BREVO_API_KEY="xsmtpsib-..."
BREVO_SMTP_USER="tuo-utente@smtp-brevo.com"
EMAIL_FROM="Nome Azienda <tua-email-verificata@dominio.it>"

# Opzionale: segreto per proteggere il Cron Job /api/reminder/process
CRON_SECRET="segreto-cron-produzione"
COMPANY_NAME="SG Serramenti S.n.c."
```

### 2. Installazione e avvio

```bash
npm install
npm run dev
```

Apri `http://localhost:3000` nel browser.

---

## 📂 Struttura Principale del Progetto

- `app/api/preventive/` — Creazione, modifica, invio PDF via email e gestione stato preventivi
- `app/api/email/` — Invio email preventivi e solleciti manuali con PDF allegato
- `app/api/reminder/process/` — Endpoint per l'invio automatico dei solleciti scaduti (Cron Job)
- `app/api/public/preventivo/[id]/` — API pubbliche protette da token HMAC per visualizzazione, invio OTP e firma/rifiuto del cliente
- `app/preventivo/[id]/conferma/` — Pagina pubblica per il cliente (firma grafica su canvas, verifica OTP o rifiuto)
- `components/preventivi/` — Interfaccia gestione preventivi (`preventivo-view.tsx`) e anteprima/stampa documento A4 (`preventivo-document.tsx`)
- `components/analytics/financial-view.tsx` — Dashboard fatturato e riepilogo mensile fornitura vs posa
- `lib/pdf-generator.ts` — Generatore server-side del PDF A4 allegato alle email
- `lib/email.ts` — Integrazione Brevo SMTP/API con template HTML e allegati PDF

## 🗄️ Backup e migrazioni

```bash
# Crea un backup JSON locale in backups/
npm run db:backup

# Ripristina un backup solo in ambiente non produttivo
npm run db:restore -- backups/backup-file.json --confirm

# Genera migrazioni Drizzle dopo modifiche allo schema
npm run db:generate

# Applica le migrazioni/configurazione al database
npm run db:migrate
```
- `lib/followup.ts` — Motore di pianificazione ed esecuzione dei solleciti automatici
- `lib/quote-signature.ts` — Firma crittografica HMAC dei link, calcolo hash SHA-256 del preventivo e certificato eIDAS
