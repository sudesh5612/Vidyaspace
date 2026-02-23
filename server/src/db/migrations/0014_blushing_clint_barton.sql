ALTER TYPE "public"."invitation_email_status" ADD VALUE 'CREATED' BEFORE 'QUEUED';--> statement-breakpoint
ALTER TABLE "invitation_email_logs" ALTER COLUMN "status" SET DEFAULT 'CREATED';