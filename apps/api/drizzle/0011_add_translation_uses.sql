CREATE TABLE "translation_uses" (
	"reader" text NOT NULL,
	"day" date NOT NULL,
	"uses" integer NOT NULL,
	CONSTRAINT "translation_uses_reader_day_pk" PRIMARY KEY("reader","day")
);
