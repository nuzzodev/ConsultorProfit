ALTER TABLE "articles" ADD COLUMN "is_orphan" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "last_verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "orphan_detected_at" timestamp;--> statement-breakpoint
CREATE INDEX "articles_is_orphan_idx" ON "articles" USING btree ("is_orphan");