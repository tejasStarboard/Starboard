ALTER TABLE "quotes"."legs" ADD COLUMN "rate_option_label" text;--> statement-breakpoint
ALTER TABLE "quotes"."legs" ADD COLUMN "rate_option_kind" text;--> statement-breakpoint
ALTER TABLE "quotes"."legs" ADD COLUMN "is_rate_alternative" boolean DEFAULT false NOT NULL;