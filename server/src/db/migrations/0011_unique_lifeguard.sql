ALTER TABLE "answers" ADD COLUMN "test_content" jsonb;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "test_content" jsonb;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "test_content" jsonb;