CREATE TABLE "payment_record" (
	"id" serial PRIMARY KEY NOT NULL,
	"commessa_id" integer NOT NULL,
	"installment_type" varchar(50) DEFAULT 'acconto' NOT NULL,
	"amount_expected" numeric(10, 2) NOT NULL,
	"amount_paid" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"due_date" timestamp,
	"paid_at" timestamp,
	"status" varchar(30) DEFAULT 'in_attesa' NOT NULL,
	"invoice_reference" varchar(150),
	"payment_method" varchar(50) DEFAULT 'bonifico',
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payment_record" ADD CONSTRAINT "payment_record_commessa_id_commessa_id_fk" FOREIGN KEY ("commessa_id") REFERENCES "public"."commessa"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paymentRecord_commessaId_idx" ON "payment_record" USING btree ("commessa_id");--> statement-breakpoint
CREATE INDEX "paymentRecord_status_idx" ON "payment_record" USING btree ("status");--> statement-breakpoint
CREATE INDEX "paymentRecord_dueDate_idx" ON "payment_record" USING btree ("due_date");
