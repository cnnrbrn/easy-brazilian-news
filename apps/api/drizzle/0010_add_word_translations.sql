CREATE TABLE "word_translations" (
	"sentence" text NOT NULL,
	"word_position" integer NOT NULL,
	"translation" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "word_translations_sentence_word_position_pk" PRIMARY KEY("sentence","word_position")
);
