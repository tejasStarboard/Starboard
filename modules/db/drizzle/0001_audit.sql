CREATE SCHEMA "audit";
--> statement-breakpoint
CREATE TABLE "audit"."entity_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"actor" text,
	"payload" jsonb,
	"diff" jsonb,
	"snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "entity_history_entity_idx" ON "audit"."entity_history" USING btree ("org_id","entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "entity_history_created_at_idx" ON "audit"."entity_history" USING btree ("created_at");