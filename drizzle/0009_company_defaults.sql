ALTER TABLE "company_settings"
	ADD COLUMN IF NOT EXISTS "default_tax_deduction_rate" integer DEFAULT 50 NOT NULL,
	ADD COLUMN IF NOT EXISTS "default_payment_terms" text,
	ADD COLUMN IF NOT EXISTS "default_followup_days" integer DEFAULT 3 NOT NULL,
	ADD COLUMN IF NOT EXISTS "default_auto_followup" boolean DEFAULT true NOT NULL;
