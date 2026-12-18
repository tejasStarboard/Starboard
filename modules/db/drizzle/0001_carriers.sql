CREATE SCHEMA "carriers";
--> statement-breakpoint
CREATE TABLE "carriers"."carriers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"type" varchar(10) DEFAULT 'FCL' NOT NULL,
	"sort_order" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "carriers"."organization_carrier_credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"carrier_id" uuid NOT NULL,
	"vault_path" text NOT NULL,
	"configured_at" timestamp with time zone,
	"updated_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "carriers"."organization_carrier_credentials" ADD CONSTRAINT "organization_carrier_credentials_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "auth"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "carriers"."organization_carrier_credentials" ADD CONSTRAINT "organization_carrier_credentials_carrier_id_carriers_id_fk" FOREIGN KEY ("carrier_id") REFERENCES "carriers"."carriers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "carriers_slug_uidx" ON "carriers"."carriers" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "org_carrier_creds_org_carrier_uidx" ON "carriers"."organization_carrier_credentials" USING btree ("organization_id","carrier_id");--> statement-breakpoint
CREATE INDEX "org_carrier_creds_organization_id_idx" ON "carriers"."organization_carrier_credentials" USING btree ("organization_id");