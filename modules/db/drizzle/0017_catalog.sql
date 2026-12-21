CREATE SCHEMA "catalog";
--> statement-breakpoint
CREATE TABLE "catalog"."items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_to" timestamp with time zone,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_items_details_object_chk" CHECK (jsonb_typeof("catalog"."items"."details") = 'object')
);
--> statement-breakpoint
ALTER TABLE "packs"."layouts" DROP CONSTRAINT "layouts_pack_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."object_defs" DROP CONSTRAINT "object_defs_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."org_packs" DROP CONSTRAINT "org_packs_kind_chk";--> statement-breakpoint
ALTER TABLE "packs"."packs" DROP CONSTRAINT "packs_kind_chk";--> statement-breakpoint
CREATE INDEX "catalog_items_org_id_idx" ON "catalog"."items" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "catalog_items_org_kind_idx" ON "catalog"."items" USING btree ("org_id","kind");--> statement-breakpoint
CREATE INDEX "catalog_items_org_status_idx" ON "catalog"."items" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "catalog_items_pack_id_idx" ON "catalog"."items" USING btree ("pack_id");--> statement-breakpoint
CREATE INDEX "catalog_items_details_gin_idx" ON "catalog"."items" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
ALTER TABLE "packs"."layouts" ADD CONSTRAINT "layouts_pack_kind_chk" CHECK ("packs"."layouts"."pack_kind" in ('quote', 'booking', 'catalog'));--> statement-breakpoint
ALTER TABLE "packs"."object_defs" ADD CONSTRAINT "object_defs_kind_chk" CHECK ("packs"."object_defs"."pack_kind" in ('quote', 'booking', 'catalog'));--> statement-breakpoint
ALTER TABLE "packs"."org_packs" ADD CONSTRAINT "org_packs_kind_chk" CHECK ("packs"."org_packs"."pack_kind" in ('quote', 'booking', 'catalog'));--> statement-breakpoint
ALTER TABLE "packs"."packs" ADD CONSTRAINT "packs_kind_chk" CHECK ("packs"."packs"."kind" in ('quote', 'booking', 'catalog'));