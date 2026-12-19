CREATE SCHEMA "credentials";
--> statement-breakpoint
CREATE TABLE "credentials"."organization_credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"vault_path" text NOT NULL,
	"configured_at" timestamp with time zone,
	"updated_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_credentials_metadata_object_chk" CHECK (jsonb_typeof("credentials"."organization_credentials"."metadata") = 'object')
);
--> statement-breakpoint
ALTER TABLE "credentials"."organization_credentials" ADD CONSTRAINT "organization_credentials_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "auth"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "org_credentials_org_vault_path_uidx" ON "credentials"."organization_credentials" USING btree ("organization_id","vault_path");--> statement-breakpoint
CREATE INDEX "org_credentials_organization_id_idx" ON "credentials"."organization_credentials" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "org_credentials_metadata_gin_idx" ON "credentials"."organization_credentials" USING gin ("metadata" jsonb_path_ops);