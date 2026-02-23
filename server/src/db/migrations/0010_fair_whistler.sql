ALTER TABLE "answers" ALTER COLUMN "answer" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "answers" ALTER COLUMN "feedback" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "question" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "question_description" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "explanation" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "tests" ALTER COLUMN "description" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "tests" ALTER COLUMN "instructions" SET DATA TYPE text;