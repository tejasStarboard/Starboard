CREATE SCHEMA "api";
--> statement-breakpoint
CREATE SCHEMA "usage";
--> statement-breakpoint
CREATE SCHEMA "billing";
--> statement-breakpoint
CREATE SCHEMA "webhooks";
--> statement-breakpoint
CREATE SCHEMA "flags";
--> statement-breakpoint
CREATE TABLE "api"."api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"tenant_id" text NOT NULL,
	"name" text DEFAULT 'default' NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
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
CREATE TABLE "webhooks"."deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"endpoint_id" uuid NOT NULL,
	"event" text NOT NULL,
	"payload" jsonb,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhooks"."endpoints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"url" text NOT NULL,
	"secret" text NOT NULL,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flags"."flag_overrides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"key" text NOT NULL,
	"enabled" boolean NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flags"."flags" (
	"key" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"description" text,
	"percentage" integer DEFAULT 0 NOT NULL,
	"rules" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "api_keys_key_hash_uidx" ON "api"."api_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE INDEX "api_keys_tenant_id_idx" ON "api"."api_keys" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "usage_events_tenant_metric_at_idx" ON "usage"."usage_events" USING btree ("tenant_id","metric","at");--> statement-breakpoint
CREATE INDEX "entitlements_org_id_idx" ON "billing"."entitlements" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "entitlements_customer_id_idx" ON "billing"."entitlements" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entitlements_stripe_customer_uidx" ON "billing"."entitlements" USING btree ("stripe_customer_id");--> statement-breakpoint
CREATE INDEX "webhook_events_type_idx" ON "billing"."webhook_events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "webhook_deliveries_endpoint_id_idx" ON "webhooks"."deliveries" USING btree ("endpoint_id");--> statement-breakpoint
CREATE INDEX "webhook_deliveries_status_idx" ON "webhooks"."deliveries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "webhook_endpoints_org_id_idx" ON "webhooks"."endpoints" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "flag_overrides_org_key_uidx" ON "flags"."flag_overrides" USING btree ("org_id","key");--> statement-breakpoint
CREATE INDEX "flag_overrides_org_id_idx" ON "flags"."flag_overrides" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "flags_enabled_idx" ON "flags"."flags" USING btree ("enabled");