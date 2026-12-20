CREATE TABLE "documents"."sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_kind" text NOT NULL,
	"pack_id" text NOT NULL,
	"collection_key" text NOT NULL,
	"name" text NOT NULL,
	"document" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sections_pack_kind_chk" CHECK ("pack_kind" in ('quote', 'booking')),
	CONSTRAINT "sections_document_object_chk" CHECK (jsonb_typeof("documents"."sections"."document") = 'object')
);
--> statement-breakpoint
DROP INDEX "documents"."templates_org_pack_idx";--> statement-breakpoint
DROP INDEX "documents"."templates_org_pack_name_uidx";--> statement-breakpoint
ALTER TABLE "documents"."templates" ADD COLUMN "pack_kind" text DEFAULT 'quote' NOT NULL;--> statement-breakpoint
CREATE INDEX "sections_org_id_idx" ON "documents"."sections" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "sections_org_pack_idx" ON "documents"."sections" USING btree ("org_id","pack_kind","pack_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sections_org_pack_name_uidx" ON "documents"."sections" USING btree ("org_id","pack_kind","pack_id","name");--> statement-breakpoint
CREATE INDEX "templates_org_pack_idx" ON "documents"."templates" USING btree ("org_id","pack_kind","pack_id");--> statement-breakpoint
CREATE UNIQUE INDEX "templates_org_pack_name_uidx" ON "documents"."templates" USING btree ("org_id","pack_kind","pack_id","name");--> statement-breakpoint
ALTER TABLE "documents"."templates" ADD CONSTRAINT "templates_pack_kind_chk" CHECK ("pack_kind" in ('quote', 'booking'));