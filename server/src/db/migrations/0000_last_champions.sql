CREATE TABLE "storage_files" (
	"id" text PRIMARY KEY NOT NULL,
	"filename" varchar(255) NOT NULL,
	"s3_key" text NOT NULL,
	"url" text NOT NULL,
	"user_id" text NOT NULL,
	"organization_id" text NOT NULL,
	"size" integer NOT NULL,
	"type" varchar(50) NOT NULL,
	"category" varchar(50) DEFAULT 'images',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
