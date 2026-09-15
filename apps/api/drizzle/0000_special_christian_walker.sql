CREATE TABLE "episodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"script" text NOT NULL,
	"audio_data" "bytea",
	"audio_duration_secs" real,
	"words" jsonb,
	"render_status" varchar(20) DEFAULT 'pending' NOT NULL,
	"rendered_at" timestamp with time zone,
	"youtube_url" varchar(255),
	"summary" text,
	"meta_description" varchar(160),
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "episodes_date_unique" UNIQUE("date"),
	CONSTRAINT "episodes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX "episodes_status_date_idx" ON "episodes" USING btree ("status","date" DESC NULLS LAST);