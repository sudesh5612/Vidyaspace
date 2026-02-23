-- Add question_description column if it doesn't already exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'questions' 
        AND column_name = 'question_description'
    ) THEN
        ALTER TABLE "questions" ADD COLUMN "question_description" text;
    END IF;
END $$;