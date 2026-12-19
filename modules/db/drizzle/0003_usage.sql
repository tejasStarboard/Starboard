CREATE SCHEMA "usage";
--> statement-breakpoint
CREATE TABLE "usage"."usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"metric" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"properties" jsonb,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "usage_events_tenant_metric_at_idx" ON "usage"."usage_events" USING btree ("tenant_id","metric","at");