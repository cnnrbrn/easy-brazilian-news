CREATE TABLE "script_prompts" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"writer_prompt" text DEFAULT '' NOT NULL,
	"checker_prompt" text DEFAULT '' NOT NULL,
	"allowed_sites" text[] DEFAULT '{}'::text[] NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "script_prompts_one_row" CHECK ("script_prompts"."id" = 1)
);
