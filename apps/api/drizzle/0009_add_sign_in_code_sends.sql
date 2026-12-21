CREATE TABLE "sign_in_code_sends" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "sign_in_code_sends_email_sent_at_idx" ON "sign_in_code_sends" USING btree ("email","sent_at");