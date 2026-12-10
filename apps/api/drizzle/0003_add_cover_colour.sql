ALTER TABLE "episodes" ADD COLUMN "cover_colour" varchar(10);--> statement-breakpoint
-- The colour each episode already has, from coverColourFor(date), so published covers don't change.
UPDATE "episodes" SET "cover_colour" = (ARRAY['coral', 'blue', 'jade', 'pink', 'sand'])[("date" - DATE '1970-01-01') % 5 + 1];
