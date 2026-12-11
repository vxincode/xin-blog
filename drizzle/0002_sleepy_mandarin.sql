ALTER TABLE "media" ADD COLUMN "bucket" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "endpoint" text DEFAULT '' NOT NULL;