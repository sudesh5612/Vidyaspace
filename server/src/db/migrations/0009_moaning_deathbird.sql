ALTER TABLE "answers"
  ALTER COLUMN "answer" TYPE jsonb USING to_jsonb("answer"),
  ALTER COLUMN "feedback" TYPE jsonb USING to_jsonb("feedback");

--> statement-breakpoint

ALTER TABLE "questions"
  ALTER COLUMN "question" TYPE jsonb USING to_jsonb("question"),
  ALTER COLUMN "question_description" TYPE jsonb USING to_jsonb("question_description"),
  ALTER COLUMN "explanation" TYPE jsonb USING to_jsonb("explanation");

--> statement-breakpoint

ALTER TABLE "tests"
  ALTER COLUMN "description" TYPE jsonb USING to_jsonb("description"),
  ALTER COLUMN "instructions" TYPE jsonb USING to_jsonb("instructions");
