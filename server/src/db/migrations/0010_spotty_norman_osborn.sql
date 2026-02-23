ALTER TABLE "tests" ALTER COLUMN "test_type" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "tests" ALTER COLUMN "test_type" SET DEFAULT 'FULL_LENGTH';