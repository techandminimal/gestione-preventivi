CREATE TABLE "quote_request" (
	"id" serial PRIMARY KEY NOT NULL,
	"preventive_id" integer NOT NULL,
	"commercial_id" text NOT NULL,
	"type" varchar(50) NOT NULL,
	"text" text NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"proposed_availability" jsonb,
	"scheduled_at" timestamp,
	"internal_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"closed_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_request" ADD CONSTRAINT "quote_request_commercial_id_user_id_fk" FOREIGN KEY ("commercial_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quoteRequest_preventiveId_idx" ON "quote_request" USING btree ("preventive_id");--> statement-breakpoint
CREATE INDEX "quoteRequest_commercialId_idx" ON "quote_request" USING btree ("commercial_id");--> statement-breakpoint
CREATE INDEX "quoteRequest_status_idx" ON "quote_request" USING btree ("status");
