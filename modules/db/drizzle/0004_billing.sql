CREATE SCHEMA "billing";
--> statement-breakpoint
CREATE TABLE "billing"."entitlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text,
	"customer_id" text,
	"plan" text DEFAULT 'free' NOT NULL,
	"seats" integer,
	"stripe_customer_id" text,
	"stripe_subscription_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing"."webhook_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "entitlements_org_id_idx" ON "billing"."entitlements" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "entitlements_customer_id_idx" ON "billing"."entitlements" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entitlements_stripe_customer_uidx" ON "billing"."entitlements" USING btree ("stripe_customer_id");--> statement-breakpoint
CREATE INDEX "webhook_events_type_idx" ON "billing"."webhook_events" USING btree ("type");