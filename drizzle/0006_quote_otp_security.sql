CREATE TABLE "quote_otp_challenge" (
	"preventive_id" integer PRIMARY KEY NOT NULL,
	"challenge_id" text NOT NULL,
	"code_hmac" varchar(64) NOT NULL,
	"expires_at" timestamp NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quote_otp_challenge" ADD CONSTRAINT "quote_otp_challenge_preventive_id_preventive_id_fk" FOREIGN KEY ("preventive_id") REFERENCES "public"."preventive"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "quote_otp_rate_limit" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"window_start" timestamp NOT NULL,
	"request_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX "quote_otp_rate_limit_window_start_idx" ON "quote_otp_rate_limit" USING btree ("window_start");
