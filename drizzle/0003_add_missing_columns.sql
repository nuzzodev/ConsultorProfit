ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "major_price" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "cost" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "img_url" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "img_url" varchar(255);
