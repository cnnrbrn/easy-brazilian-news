CREATE TABLE "episode_pdfs" (
	"episode_id" integer NOT NULL,
	"theme" varchar(10) NOT NULL,
	"built_from" timestamp with time zone NOT NULL,
	"pdf" "bytea" NOT NULL,
	CONSTRAINT "episode_pdfs_episode_id_theme_pk" PRIMARY KEY("episode_id","theme")
);
--> statement-breakpoint
ALTER TABLE "episode_pdfs" ADD CONSTRAINT "episode_pdfs_episode_id_episodes_id_fk" FOREIGN KEY ("episode_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;