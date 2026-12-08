import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  phone: varchar("phone", { length: 30 }),
  role: varchar("role", { length: 20 }).default("sales").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  deletedAt: timestamp("deleted_at"),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

export const quoteOtpRateLimit = pgTable(
  "quote_otp_rate_limit",
  {
    key: varchar("key", { length: 64 }).primaryKey(),
    windowStart: timestamp("window_start").notNull(),
    requestCount: integer("request_count").default(0).notNull(),
  },
  (table) => [index("quote_otp_rate_limit_window_start_idx").on(table.windowStart)]
);

export const customer = pgTable("customer", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  phone: varchar("phone", { length: 30 }),
  vatNumber: varchar("vat_number", { length: 30 }),
  address: text("address"),
  contactPerson: text("contact_person"),
  commercialId: text("commercial_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const preventive = pgTable(
  "preventive",
  {
    id: serial("id").primaryKey(),
    quoteNumber: varchar("quote_number", { length: 30 }).notNull().unique(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customer.id),
    commercialId: text("commercial_id")
      .notNull()
      .references(() => user.id),
    status: varchar("status", { length: 30 }).default("draft").notNull(),
    totalAmount: numeric("total_amount", { precision: 10, scale: 2 })
      .default("0.00")
      .notNull(),
    followupDays: integer("followup_days").default(3).notNull(),
    autoFollowup: boolean("auto_followup").default(false).notNull(),
    pdfUrl: text("pdf_url"),
    objective: text("objective"),
    timeline: text("timeline"),
    setupFee: numeric("setup_fee", { precision: 10, scale: 2 }).default("0.00"),
    monthlyFee: numeric("monthly_fee", { precision: 10, scale: 2 }).default("0.00"),
    plannedWorkDate: timestamp("planned_work_date"),
    installationFee: numeric("installation_fee", { precision: 10, scale: 2 }).default("0.00"),
    discountRate: numeric("discount_rate", { precision: 5, scale: 2 }).default("0.00"),
    discountAmount: numeric("discount_amount", { precision: 10, scale: 2 }).default("0.00"),
    taxDeductionRate: integer("tax_deduction_rate").default(50),
    paymentTerms: text("payment_terms"),
    notes: text("notes"),
    companyName: text("company_name").default("SG Serramenti S.n.c."),
    companyClaim: text("company_claim").default("Fornitura & Posa Certificata Serramenti ad Alta Efficienza"),
    recipientAddress: text("recipient_address"),
    recipientContact: text("recipient_contact"),
    modules: jsonb("modules"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    sentAt: timestamp("sent_at"),
  },
  (table) => [
    index("preventive_customerId_idx").on(table.customerId),
    index("preventive_commercialId_idx").on(table.commercialId),
  ]
);

export const quoteOtpChallenge = pgTable("quote_otp_challenge", {
  preventiveId: integer("preventive_id")
    .primaryKey()
    .references(() => preventive.id, { onDelete: "cascade" }),
  challengeId: text("challenge_id").notNull(),
  codeHmac: varchar("code_hmac", { length: 64 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  attempts: integer("attempts").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const preventivo = preventive;

export const service = pgTable(
  "service",
  {
    id: serial("id").primaryKey(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 150 }).notNull(),
    description: text("description"),
    practicalBenefit: text("practical_benefit"),
    quantity: integer("quantity").default(1).notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  },
  (table) => [index("service_preventiveId_idx").on(table.preventiveId)]
);

export const email = pgTable(
  "email",
  {
    id: serial("id").primaryKey(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id),
    commercialId: text("commercial_id")
      .notNull()
      .references(() => user.id),
    mittente: varchar("mittente", { length: 150 }).notNull(),
    destinatario: varchar("destinatario", { length: 150 }).notNull(),
    object: varchar("object", { length: 255 }).notNull(),
    body: text("body").notNull(),
    emailType: varchar("email_type", { length: 30 })
      .default("initial_quote")
      .notNull(),
    status: varchar("status", { length: 20 }).default("queued").notNull(),
    sentAt: timestamp("sent_at"),
  },
  (table) => [
    index("email_preventiveId_idx").on(table.preventiveId),
    index("email_commercialId_idx").on(table.commercialId),
  ]
);

export const reminder = pgTable(
  "reminder",
  {
    id: serial("id").primaryKey(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id),
    emailsId: integer("emails_id")
      .notNull()
      .references(() => email.id),
    commercialId: text("commercial_id")
      .notNull()
      .references(() => user.id),
    text: text("text").notNull(),
    triggerType: varchar("trigger_type", { length: 30 }).notNull(),
    scheduledAt: timestamp("scheduled_at").notNull(),
    status: varchar("status", { length: 20 }).default("pending").notNull(),
  },
  (table) => [
    index("reminder_preventiveId_idx").on(table.preventiveId),
    index("reminder_emailsId_idx").on(table.emailsId),
    index("reminder_commercialId_idx").on(table.commercialId),
  ]
);

export const commessa = pgTable(
  "commessa",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 50 }).notNull().unique(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id, { onDelete: "cascade" }),
    phase: varchar("phase", { length: 50 }).default("rilievo").notNull(),
    assignedTechnicianId: text("assigned_technician_id").references(() => user.id, {
      onDelete: "set null",
    }),
    supplierCost: numeric("supplier_cost", { precision: 10, scale: 2 })
      .default("0.00")
      .notNull(),
    installationCost: numeric("installation_cost", { precision: 10, scale: 2 })
      .default("0.00")
      .notNull(),
    notes: text("notes"),
    rilievoPlannedAt: timestamp("rilievo_planned_at"),
    rilievoActualAt: timestamp("rilievo_actual_at"),
    produzionePlannedAt: timestamp("produzione_planned_at"),
    produzioneActualAt: timestamp("produzione_actual_at"),
    consegnaPlannedAt: timestamp("consegna_planned_at"),
    consegnaActualAt: timestamp("consegna_actual_at"),
    posaPlannedAt: timestamp("posa_planned_at"),
    posaActualAt: timestamp("posa_actual_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("commessa_preventiveId_idx").on(table.preventiveId),
    index("commessa_phase_idx").on(table.phase),
  ]
);

export const commessaPhase = pgTable("commessa_phase", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 50 }).notNull().unique(),
  label: varchar("label", { length: 80 }).notNull(),
  position: integer("position").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const quoteRequest = pgTable(
  "quote_request",
  {
    id: serial("id").primaryKey(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id, { onDelete: "cascade" }),
    commercialId: text("commercial_id")
      .notNull()
      .references(() => user.id),
    type: varchar("type", { length: 50 }).notNull(), // question, change_request, survey
    text: text("text").notNull(),
    status: varchar("status", { length: 30 }).default("open").notNull(), // open, in_progress, closed
    proposedAvailability: jsonb("proposed_availability").$type<string[]>(),
    scheduledAt: timestamp("scheduled_at"), // sopralluogo o appuntamento confermato
    internalNotes: text("internal_notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    closedAt: timestamp("closed_at"),
  },
  (table) => [
    index("quoteRequest_preventiveId_idx").on(table.preventiveId),
    index("quoteRequest_commercialId_idx").on(table.commercialId),
    index("quoteRequest_status_idx").on(table.status),
  ]
);

export const appointment = pgTable(
  "appointment",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customer.id, { onDelete: "cascade" }),
    commessaId: integer("commessa_id")
      .references(() => commessa.id, { onDelete: "set null" }),
    preventiveId: integer("preventive_id")
      .references(() => preventive.id, { onDelete: "set null" }),
    type: varchar("type", { length: 50 }).notNull(), // sopraluogo, rilievo, consegna, posa
    title: varchar("title", { length: 200 }).notNull(),
    status: varchar("status", { length: 30 }).default("confermato").notNull(), // proposto, confermato, completato, riprogrammato
    startDate: timestamp("start_date").notNull(),
    durationMinutes: integer("duration_minutes").default(60).notNull(),
    address: text("address"),
    assignedTeam: varchar("assigned_team", { length: 150 }), // referente tecnico o squadra di posa (es. Squadra Alpha, Marco Tecnico)
    assignedTechnicianId: text("assigned_technician_id").references(() => user.id, {
      onDelete: "set null",
    }),
    supplierCost: numeric("supplier_cost", { precision: 10, scale: 2 })
      .default("0.00")
      .notNull(),
    installationCost: numeric("installation_cost", { precision: 10, scale: 2 })
      .default("0.00")
      .notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("appointment_customerId_idx").on(table.customerId),
    index("appointment_commessaId_idx").on(table.commessaId),
    index("appointment_preventiveId_idx").on(table.preventiveId),
    index("appointment_startDate_idx").on(table.startDate),
    index("appointment_status_idx").on(table.status),
    index("appointment_assignedTeam_idx").on(table.assignedTeam),
  ]
);

export const paymentRecord = pgTable(
  "payment_record",
  {
    id: serial("id").primaryKey(),
    preventiveId: integer("preventive_id")
      .notNull()
      .references(() => preventive.id, { onDelete: "cascade" }),
    installmentType: varchar("installment_type", { length: 50 }).default("acconto").notNull(), // acconto, saldo, rata
    amountExpected: numeric("amount_expected", { precision: 10, scale: 2 }).notNull(),
    amountPaid: numeric("amount_paid", { precision: 10, scale: 2 }).default("0.00").notNull(),
    dueDate: timestamp("due_date"),
    paidAt: timestamp("paid_at"),
    status: varchar("status", { length: 30 }).default("in_attesa").notNull(), // in_attesa, parziale, incassato, scaduto
    invoiceReference: varchar("invoice_reference", { length: 150 }), // Rif. testuale: es. "Fattura acconto n. 12/2026"
    paymentMethod: varchar("payment_method", { length: 50 }).default("bonifico"), // bonifico, pos, contanti, riba
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("paymentRecord_preventiveId_idx").on(table.preventiveId),
    index("paymentRecord_status_idx").on(table.status),
    index("paymentRecord_dueDate_idx").on(table.dueDate),
  ]
);

export const priceListCategory = pgTable("price_list_category", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const priceListItem = pgTable("price_list_item", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  description: text("description"),
  practicalBenefit: text("practical_benefit"),
  timeline: text("timeline"),
  category: varchar("category", { length: 80 }).default("").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 })
    .default("0.00")
    .notNull(),
  unit: varchar("unit", { length: 30 }).default("pz").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const companySettings = pgTable("company_settings", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  claim: varchar("claim", { length: 255 }),
  category: varchar("category", { length: 100 }),
  vatNumber: varchar("vat_number", { length: 50 }),
  address: text("address"),
  iban: varchar("iban", { length: 50 }),
  email: varchar("email", { length: 150 }),
  phone: varchar("phone", { length: 50 }),
  logoUrl: text("logo_url"),
  defaultTaxDeductionRate: integer("default_tax_deduction_rate").default(50).notNull(),
  defaultPaymentTerms: text("default_payment_terms"),
  defaultFollowupDays: integer("default_followup_days").default(3).notNull(),
  defaultAutoFollowup: boolean("default_auto_followup").default(true).notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  preventivi: many(preventive),
  emails: many(email),
  reminders: many(reminder),
  quoteRequests: many(quoteRequest),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const customerRelations = relations(customer, ({ many }) => ({
  preventivi: many(preventive),
  appointments: many(appointment),
}));

export const preventiveRelations = relations(preventive, ({ one, many }) => ({
  customer: one(customer, {
    fields: [preventive.customerId],
    references: [customer.id],
  }),
  commercial: one(user, {
    fields: [preventive.commercialId],
    references: [user.id],
  }),
  services: many(service),
  emails: many(email),
  reminders: many(reminder),
  commessa: one(commessa, {
    fields: [preventive.id],
    references: [commessa.preventiveId],
  }),
  quoteRequests: many(quoteRequest),
  appointments: many(appointment),
}));

export const quoteRequestRelations = relations(quoteRequest, ({ one }) => ({
  preventive: one(preventive, {
    fields: [quoteRequest.preventiveId],
    references: [preventive.id],
  }),
  commercial: one(user, {
    fields: [quoteRequest.commercialId],
    references: [user.id],
  }),
}));

export const commessaRelations = relations(commessa, ({ one, many }) => ({
  preventive: one(preventive, {
    fields: [commessa.preventiveId],
    references: [preventive.id],
  }),
  appointments: many(appointment),
  payments: many(paymentRecord),
}));

export const paymentRecordRelations = relations(paymentRecord, ({ one }) => ({
  preventive: one(preventive, {
    fields: [paymentRecord.preventiveId],
    references: [preventive.id],
  }),
}));

export const appointmentRelations = relations(appointment, ({ one }) => ({
  customer: one(customer, {
    fields: [appointment.customerId],
    references: [customer.id],
  }),
  commessa: one(commessa, {
    fields: [appointment.commessaId],
    references: [commessa.id],
  }),
  preventive: one(preventive, {
    fields: [appointment.preventiveId],
    references: [preventive.id],
  }),
}));

export const serviceRelations = relations(service, ({ one }) => ({
  preventive: one(preventive, {
    fields: [service.preventiveId],
    references: [preventive.id],
  }),
}));

export const emailRelations = relations(email, ({ one, many }) => ({
  preventive: one(preventive, {
    fields: [email.preventiveId],
    references: [preventive.id],
  }),
  commercial: one(user, {
    fields: [email.commercialId],
    references: [user.id],
  }),
  reminders: many(reminder),
}));

export const reminderRelations = relations(reminder, ({ one }) => ({
  preventive: one(preventive, {
    fields: [reminder.preventiveId],
    references: [preventive.id],
  }),
  email: one(email, {
    fields: [reminder.emailsId],
    references: [email.id],
  }),
  commercial: one(user, {
    fields: [reminder.commercialId],
    references: [user.id],
  }),
}));
