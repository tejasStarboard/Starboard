CREATE SCHEMA "quotes";
--> statement-breakpoint
CREATE TABLE "quotes"."charge_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"kind" text DEFAULT 'surcharge' NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"buy_amount" numeric(18, 4),
	"sell_amount" numeric(18, 4),
	"included_in_total" boolean DEFAULT true NOT NULL,
	"margin_mode" text,
	"margin_value" numeric(18, 4),
	"margin_source" text,
	"pricing_tier_id" text,
	"source_charge_id" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charge_lines_details_object_chk" CHECK (jsonb_typeof("quotes"."charge_lines"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "quotes"."org_counters" (
	"org_id" text PRIMARY KEY NOT NULL,
	"next_rfq_seq" integer DEFAULT 1 NOT NULL,
	"next_quote_seq" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes"."pricing_tiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"name" text NOT NULL,
	"is_global_default" boolean DEFAULT false NOT NULL,
	"margin_mode" text DEFAULT 'percentage' NOT NULL,
	"margin_value" numeric(18, 4) DEFAULT '10' NOT NULL,
	"min_margin_pct" numeric(18, 4),
	"max_margin_pct" numeric(18, 4),
	"currency" text DEFAULT 'USD' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes"."quote_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"quote_id" uuid NOT NULL,
	"type" text NOT NULL,
	"actor_user_id" text,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes"."quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"rfq_id" uuid NOT NULL,
	"quote_number" text NOT NULL,
	"short_id" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"display_currency" text DEFAULT 'USD' NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_to" timestamp with time zone,
	"customer_company_id" text,
	"customer_name_snapshot" text,
	"customer_email_snapshot" text,
	"customer_company_type" text,
	"labels" text[] DEFAULT '{}' NOT NULL,
	"total_sell_amount" numeric(18, 4),
	"total_buy_amount" numeric(18, 4),
	"totals_as_of_version" integer,
	"fx_as_of" timestamp with time zone,
	"pricing_tier_id" text,
	"pricing_tier_name_snapshot" text,
	"owner_user_id" text,
	"supersedes_quote_id" uuid,
	"outcome_reason" text,
	"sent_at" timestamp with time zone,
	"won_at" timestamp with time zone,
	"lost_at" timestamp with time zone,
	"expired_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_details_object_chk" CHECK (jsonb_typeof("quotes"."quotes"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "quotes"."quote_sends" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"quote_version" integer NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_user_id" text,
	"display_currency" text NOT NULL,
	"total_sell_amount" numeric(18, 4),
	"total_buy_amount" numeric(18, 4),
	"pdf_storage_key" text,
	"xlsx_storage_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes"."rfqs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"rfq_number" text NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"subject" text,
	"customer_company_id" text,
	"customer_name_snapshot" text,
	"customer_email_snapshot" text,
	"current_quote_id" uuid,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotes"."charge_lines" ADD CONSTRAINT "charge_lines_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "quotes"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes"."quote_events" ADD CONSTRAINT "quote_events_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "quotes"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes"."quotes" ADD CONSTRAINT "quotes_rfq_id_rfqs_id_fk" FOREIGN KEY ("rfq_id") REFERENCES "quotes"."rfqs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes"."quote_sends" ADD CONSTRAINT "quote_sends_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "quotes"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "charge_lines_quote_id_idx" ON "quotes"."charge_lines" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "charge_lines_details_gin_idx" ON "quotes"."charge_lines" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "pricing_tiers_org_id_idx" ON "quotes"."pricing_tiers" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pricing_tiers_org_name_uidx" ON "quotes"."pricing_tiers" USING btree ("org_id","name");--> statement-breakpoint
CREATE INDEX "quote_events_quote_id_idx" ON "quotes"."quote_events" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "quote_events_org_id_idx" ON "quotes"."quote_events" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "quote_events_created_at_idx" ON "quotes"."quote_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_org_number_uidx" ON "quotes"."quotes" USING btree ("org_id","quote_number");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_org_short_id_uidx" ON "quotes"."quotes" USING btree ("org_id","short_id");--> statement-breakpoint
CREATE INDEX "quotes_org_id_idx" ON "quotes"."quotes" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "quotes_rfq_id_idx" ON "quotes"."quotes" USING btree ("rfq_id");--> statement-breakpoint
CREATE INDEX "quotes_status_idx" ON "quotes"."quotes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "quotes_customer_company_type_idx" ON "quotes"."quotes" USING btree ("customer_company_type");--> statement-breakpoint
CREATE INDEX "quotes_details_gin_idx" ON "quotes"."quotes" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "quote_sends_quote_id_idx" ON "quotes"."quote_sends" USING btree ("quote_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rfqs_org_number_uidx" ON "quotes"."rfqs" USING btree ("org_id","rfq_number");--> statement-breakpoint
CREATE INDEX "rfqs_org_id_idx" ON "quotes"."rfqs" USING btree ("org_id");--> statement-breakpoint
ALTER TABLE "quotes"."quotes" ADD CONSTRAINT "quotes_short_id_format_chk" CHECK ("short_id" ~ '^[A-Z0-9]{6}$');
