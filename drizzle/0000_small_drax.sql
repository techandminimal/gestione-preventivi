CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(150) NOT NULL,
	"email" varchar(150) NOT NULL,
	"phone" varchar(30),
	"vat_number" varchar(30),
	"address" text,
	"contact_person" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "email" (
	"id" serial PRIMARY KEY NOT NULL,
	"preventive_id" integer NOT NULL,
	"commercial_id" text NOT NULL,
	"mittente" varchar(150) NOT NULL,
	"destinatario" varchar(150) NOT NULL,
	"object" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"email_type" varchar(30) DEFAULT 'initial_quote' NOT NULL,
	"status" varchar(20) DEFAULT 'queued' NOT NULL,
	"sent_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "preventive" (
	"id" serial PRIMARY KEY NOT NULL,
	"quote_number" varchar(30) NOT NULL,
	"customer_id" integer NOT NULL,
	"commercial_id" text NOT NULL,
	"status" varchar(30) DEFAULT 'draft' NOT NULL,
	"total_amount" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"followup_days" integer DEFAULT 3 NOT NULL,
	"auto_followup" boolean DEFAULT false NOT NULL,
	"pdf_url" text,
	"objective" text,
	"timeline" text,
	"setup_fee" numeric(10, 2) DEFAULT '0.00',
	"installation_fee" numeric(10, 2) DEFAULT '0.00',
	"monthly_fee" numeric(10, 2) DEFAULT '0.00',
	"discount_rate" numeric(5, 2) DEFAULT '0.00',
	"discount_amount" numeric(10, 2) DEFAULT '0.00',
	"tax_deduction_rate" integer DEFAULT 50,
	"payment_terms" text,
	"notes" text,
	"company_name" text DEFAULT 'Infissi & Design S.r.l.',
	"company_claim" text DEFAULT 'Fornitura & Posa Certificata Serramenti ad Alta Efficienza',
	"recipient_address" text,
	"recipient_contact" text,
	"modules" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"sent_at" timestamp,
	CONSTRAINT "preventive_quote_number_unique" UNIQUE("quote_number")
);
--> statement-breakpoint
CREATE TABLE "reminder" (
	"id" serial PRIMARY KEY NOT NULL,
	"preventive_id" integer NOT NULL,
	"emails_id" integer NOT NULL,
	"commercial_id" text NOT NULL,
	"text" text NOT NULL,
	"trigger_type" varchar(30) NOT NULL,
	"scheduled_at" timestamp NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service" (
	"id" serial PRIMARY KEY NOT NULL,
	"preventive_id" integer NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"practical_benefit" text,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price" numeric(10, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"phone" varchar(30),
	"role" varchar(20) DEFAULT 'sales' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email" ADD CONSTRAINT "email_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email" ADD CONSTRAINT "email_commercial_id_user_id_fk" FOREIGN KEY ("commercial_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preventive" ADD CONSTRAINT "preventive_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preventive" ADD CONSTRAINT "preventive_commercial_id_user_id_fk" FOREIGN KEY ("commercial_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_emails_id_email_id_fk" FOREIGN KEY ("emails_id") REFERENCES "public"."email"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_commercial_id_user_id_fk" FOREIGN KEY ("commercial_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service" ADD CONSTRAINT "service_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_preventiveId_idx" ON "email" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "email_commercialId_idx" ON "email" USING btree ("commercial_id");--> statement-breakpoint
CREATE INDEX "preventive_customerId_idx" ON "preventive" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "preventive_commercialId_idx" ON "preventive" USING btree ("commercial_id");--> statement-breakpoint
CREATE INDEX "reminder_preventiveId_idx" ON "reminder" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "reminder_emailsId_idx" ON "reminder" USING btree ("emails_id");--> statement-breakpoint
CREATE INDEX "reminder_commercialId_idx" ON "reminder" USING btree ("commercial_id");--> statement-breakpoint
CREATE INDEX "service_preventiveId_idx" ON "service" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");