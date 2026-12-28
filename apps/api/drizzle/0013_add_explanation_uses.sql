CREATE TABLE "explanation_uses" (
	"reader" text NOT NULL,
	"day" date NOT NULL,
	"uses" integer NOT NULL,
	CONSTRAINT "explanation_uses_reader_day_pk" PRIMARY KEY("reader","day")
);
