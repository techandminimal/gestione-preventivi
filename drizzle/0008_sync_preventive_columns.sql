ALTER TABLE "preventive"
	ADD COLUMN IF NOT EXISTS "setup_fee" numeric(10, 2) DEFAULT '0.00',
	ADD COLUMN IF NOT EXISTS "monthly_fee" numeric(10, 2) DEFAULT '0.00',
	ADD COLUMN IF NOT EXISTS "planned_work_date" timestamp;
