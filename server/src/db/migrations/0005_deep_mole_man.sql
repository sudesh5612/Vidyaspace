ALTER TABLE "tests"
ADD COLUMN IF NOT EXISTS "is_published" boolean DEFAULT false NOT NULL;

--> statement-breakpoint

ALTER TABLE "tests"
ADD COLUMN IF NOT EXISTS "tags" jsonb DEFAULT '[]'::jsonb NOT NULL;
