-- Add 'PROCESSING' enum value if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'PROCESSING' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'recording_status')
    ) THEN
        ALTER TYPE "public"."recording_status" ADD VALUE 'PROCESSING' BEFORE 'COMPLETED';
    END IF;
END $$;--> statement-breakpoint
DROP INDEX IF EXISTS "user_test_org_idx";--> statement-breakpoint
ALTER TABLE "test_submissions" ADD COLUMN IF NOT EXISTS "attempt_number" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
DO $$
BEGIN
  -- Set attempt_number for existing records based on their creation order
  -- This ensures existing submissions get proper sequential attempt numbers
  WITH numbered_submissions AS (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY user_id, test_id, organization_id 
        ORDER BY started_at
      ) as row_num
    FROM test_submissions
  )
  UPDATE test_submissions ts
  SET attempt_number = ns.row_num
  FROM numbered_submissions ns
  WHERE ts.id = ns.id AND ts.attempt_number != ns.row_num;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_test_org_attempt_idx" ON "test_submissions" USING btree ("user_id","test_id","organization_id","attempt_number");