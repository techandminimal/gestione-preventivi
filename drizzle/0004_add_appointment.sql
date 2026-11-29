CREATE TABLE "appointment" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" integer NOT NULL,
	"commessa_id" integer,
	"preventive_id" integer,
	"type" varchar(50) NOT NULL,
	"title" varchar(200) NOT NULL,
	"status" varchar(30) DEFAULT 'confermato' NOT NULL,
	"start_date" timestamp NOT NULL,
	"duration_minutes" integer DEFAULT 60 NOT NULL,
	"address" text,
	"assigned_team" varchar(150),
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_commessa_id_commessa_id_fk" FOREIGN KEY ("commessa_id") REFERENCES "public"."commessa"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointment_customerId_idx" ON "appointment" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "appointment_commessaId_idx" ON "appointment" USING btree ("commessa_id");--> statement-breakpoint
CREATE INDEX "appointment_preventiveId_idx" ON "appointment" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "appointment_startDate_idx" ON "appointment" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "appointment_status_idx" ON "appointment" USING btree ("status");--> statement-breakpoint
CREATE INDEX "appointment_assignedTeam_idx" ON "appointment" USING btree ("assigned_team");
