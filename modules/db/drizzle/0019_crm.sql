CREATE SCHEMA "crm";
--> statement-breakpoint
CREATE TABLE "crm"."accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_accounts_details_object_chk" CHECK (jsonb_typeof("crm"."accounts"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"kind" text DEFAULT 'note' NOT NULL,
	"subject" text NOT NULL,
	"body" text,
	"parent_kind" text NOT NULL,
	"parent_id" uuid NOT NULL,
	"due_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"status" text DEFAULT 'open' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_activities_details_object_chk" CHECK (jsonb_typeof("crm"."activities"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."campaign_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"campaign_id" uuid NOT NULL,
	"member_kind" text NOT NULL,
	"member_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm"."campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_campaigns_details_object_chk" CHECK (jsonb_typeof("crm"."campaigns"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"account_id" uuid,
	"contact_id" uuid,
	"subject" text NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_cases_details_object_chk" CHECK (jsonb_typeof("crm"."cases"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"account_id" uuid,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"status" text DEFAULT 'active' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_contacts_details_object_chk" CHECK (jsonb_typeof("crm"."contacts"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"name" text NOT NULL,
	"company_name" text,
	"email" text,
	"phone" text,
	"status" text DEFAULT 'new' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"converted_account_id" uuid,
	"converted_contact_id" uuid,
	"converted_opportunity_id" uuid,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_leads_details_object_chk" CHECK (jsonb_typeof("crm"."leads"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."opportunities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"account_id" uuid,
	"contact_id" uuid,
	"name" text NOT NULL,
	"stage" text DEFAULT 'prospecting' NOT NULL,
	"amount" numeric(14, 2),
	"currency" text DEFAULT 'USD' NOT NULL,
	"quote_id" uuid,
	"status" text DEFAULT 'open' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_opportunities_details_object_chk" CHECK (jsonb_typeof("crm"."opportunities"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "crm"."rate_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"account_id" uuid,
	"quote_id" uuid,
	"name" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crm_rate_requests_details_object_chk" CHECK (jsonb_typeof("crm"."rate_requests"."details") = 'object')
);
--> statement-breakpoint
ALTER TABLE "packs"."layouts" DROP CONSTRAINT "layouts_pack_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."object_defs" DROP CONSTRAINT "object_defs_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."org_packs" DROP CONSTRAINT "org_packs_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."packs" DROP CONSTRAINT "packs_kind_chk";--> statement-breakpoint
ALTER TABLE "crm"."campaign_members" ADD CONSTRAINT "campaign_members_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "crm"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."cases" ADD CONSTRAINT "cases_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "crm"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."cases" ADD CONSTRAINT "cases_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "crm"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."contacts" ADD CONSTRAINT "contacts_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "crm"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."leads" ADD CONSTRAINT "leads_converted_account_id_accounts_id_fk" FOREIGN KEY ("converted_account_id") REFERENCES "crm"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."leads" ADD CONSTRAINT "leads_converted_contact_id_contacts_id_fk" FOREIGN KEY ("converted_contact_id") REFERENCES "crm"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."opportunities" ADD CONSTRAINT "opportunities_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "crm"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."opportunities" ADD CONSTRAINT "opportunities_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "crm"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."rate_requests" ADD CONSTRAINT "rate_requests_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "crm"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "crm_accounts_org_id_idx" ON "crm"."accounts" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_accounts_org_status_idx" ON "crm"."accounts" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "crm_accounts_org_active_idx" ON "crm"."accounts" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_accounts_pack_id_idx" ON "crm"."accounts" USING btree ("pack_id");--> statement-breakpoint
CREATE INDEX "crm_accounts_details_gin_idx" ON "crm"."accounts" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_activities_org_id_idx" ON "crm"."activities" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_activities_parent_idx" ON "crm"."activities" USING btree ("org_id","parent_kind","parent_id");--> statement-breakpoint
CREATE INDEX "crm_activities_org_active_idx" ON "crm"."activities" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_activities_details_gin_idx" ON "crm"."activities" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_campaign_members_campaign_idx" ON "crm"."campaign_members" USING btree ("campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "crm_campaign_members_uidx" ON "crm"."campaign_members" USING btree ("campaign_id","member_kind","member_id");--> statement-breakpoint
CREATE INDEX "crm_campaigns_org_id_idx" ON "crm"."campaigns" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_campaigns_org_status_idx" ON "crm"."campaigns" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "crm_campaigns_org_active_idx" ON "crm"."campaigns" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_campaigns_details_gin_idx" ON "crm"."campaigns" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_cases_org_id_idx" ON "crm"."cases" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_cases_account_id_idx" ON "crm"."cases" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "crm_cases_org_status_idx" ON "crm"."cases" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "crm_cases_org_active_idx" ON "crm"."cases" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_cases_details_gin_idx" ON "crm"."cases" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_contacts_org_id_idx" ON "crm"."contacts" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_contacts_account_id_idx" ON "crm"."contacts" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "crm_contacts_org_active_idx" ON "crm"."contacts" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_contacts_details_gin_idx" ON "crm"."contacts" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_leads_org_id_idx" ON "crm"."leads" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_leads_org_status_idx" ON "crm"."leads" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "crm_leads_org_active_idx" ON "crm"."leads" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_leads_details_gin_idx" ON "crm"."leads" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_opportunities_org_id_idx" ON "crm"."opportunities" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_opportunities_account_id_idx" ON "crm"."opportunities" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "crm_opportunities_quote_id_idx" ON "crm"."opportunities" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "crm_opportunities_org_stage_idx" ON "crm"."opportunities" USING btree ("org_id","stage");--> statement-breakpoint
CREATE INDEX "crm_opportunities_org_active_idx" ON "crm"."opportunities" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_opportunities_details_gin_idx" ON "crm"."opportunities" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "crm_rate_requests_org_id_idx" ON "crm"."rate_requests" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "crm_rate_requests_account_id_idx" ON "crm"."rate_requests" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "crm_rate_requests_quote_id_idx" ON "crm"."rate_requests" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "crm_rate_requests_org_status_idx" ON "crm"."rate_requests" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "crm_rate_requests_org_active_idx" ON "crm"."rate_requests" USING btree ("org_id","is_active");--> statement-breakpoint
CREATE INDEX "crm_rate_requests_details_gin_idx" ON "crm"."rate_requests" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
ALTER TABLE "packs"."layouts" ADD CONSTRAINT "layouts_pack_kind_chk" CHECK ("packs"."layouts"."pack_kind" in ('quote', 'booking', 'catalog', 'crm'));--> statement-breakpoint
ALTER TABLE "packs"."object_defs" ADD CONSTRAINT "object_defs_kind_chk" CHECK ("packs"."object_defs"."pack_kind" in ('quote', 'booking', 'catalog', 'crm'));--> statement-breakpoint
ALTER TABLE "packs"."org_packs" ADD CONSTRAINT "org_packs_kind_chk" CHECK ("packs"."org_packs"."pack_kind" in ('quote', 'booking', 'catalog', 'crm'));--> statement-breakpoint
ALTER TABLE "packs"."packs" ADD CONSTRAINT "packs_kind_chk" CHECK ("packs"."packs"."kind" in ('quote', 'booking', 'catalog', 'crm'));