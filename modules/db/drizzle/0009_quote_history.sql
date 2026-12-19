CREATE TABLE "quotes"."quote_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"quote_id" uuid NOT NULL,
	"type" text NOT NULL,
	"actor_user_id" text,
	"payload" jsonb,
	"snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotes"."quote_history" ADD CONSTRAINT "quote_history_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "quotes"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_history_quote_id_idx" ON "quotes"."quote_history" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "quote_history_org_id_idx" ON "quotes"."quote_history" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "quote_history_created_at_idx" ON "quotes"."quote_history" USING btree ("created_at");