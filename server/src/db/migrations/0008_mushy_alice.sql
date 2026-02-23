ALTER TABLE "questions"
ADD COLUMN IF NOT EXISTS "explanation_images" jsonb DEFAULT '[]'::jsonb NOT NULL;
