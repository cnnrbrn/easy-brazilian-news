CREATE TABLE "word_explanations" (
	"episode_id" integer NOT NULL,
	"transcript_position" integer NOT NULL,
	"explanation" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "word_explanations_episode_id_transcript_position_pk" PRIMARY KEY("episode_id","transcript_position")
);
--> statement-breakpoint
ALTER TABLE "word_explanations" ADD CONSTRAINT "word_explanations_episode_id_episodes_id_fk" FOREIGN KEY ("episode_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;