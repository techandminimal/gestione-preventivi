CREATE TABLE "commessa" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(50) NOT NULL,
	"preventive_id" integer NOT NULL,
	"phase" varchar(50) DEFAULT 'rilievo' NOT NULL,
	"notes" text,
	"rilievo_planned_at" timestamp,
	"rilievo_actual_at" timestamp,
	"produzione_planned_at" timestamp,
	"produzione_actual_at" timestamp,
	"consegna_planned_at" timestamp,
	"consegna_actual_at" timestamp,
	"posa_planned_at" timestamp,
	"posa_actual_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "commessa_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "commessa" ADD CONSTRAINT "commessa_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "commessa_preventiveId_idx" ON "commessa" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "commessa_phase_idx" ON "commessa" USING btree ("phase");
