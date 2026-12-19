CREATE SCHEMA "documents";
--> statement-breakpoint
CREATE TABLE "documents"."templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"name" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"document" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "templates_document_object_chk" CHECK (jsonb_typeof("documents"."templates"."document") = 'object')
);
--> statement-breakpoint
CREATE INDEX "templates_org_id_idx" ON "documents"."templates" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "templates_org_pack_idx" ON "documents"."templates" USING btree ("org_id","pack_id");--> statement-breakpoint
CREATE UNIQUE INDEX "templates_org_pack_name_uidx" ON "documents"."templates" USING btree ("org_id","pack_id","name");