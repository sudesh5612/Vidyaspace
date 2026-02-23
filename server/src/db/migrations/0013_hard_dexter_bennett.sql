CREATE TYPE "public"."invitation_email_status" AS ENUM('QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'BOUNCED');--> statement-breakpoint
CREATE TABLE "invitation_email_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"invitation_id" text NOT NULL,
	"to_email" varchar(255) NOT NULL,
	"message_id" varchar(255),
	"status" "invitation_email_status" DEFAULT 'QUEUED' NOT NULL,
	"error" text,
	"provider_payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invitation_email_logs" ADD CONSTRAINT "invitation_email_logs_invitation_id_organization_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."organization_invitations"("id") ON DELETE cascade ON UPDATE no action;