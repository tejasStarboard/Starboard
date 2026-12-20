CREATE SCHEMA "packs";
--> statement-breakpoint
CREATE TABLE "packs"."field_defs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"object_def_id" uuid NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"field_type" text DEFAULT 'text' NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"filterable" boolean DEFAULT false NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "field_defs_details_object_chk" CHECK (jsonb_typeof("packs"."field_defs"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "packs"."layouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pack_kind" text NOT NULL,
	"pack_id" text NOT NULL,
	"key" text NOT NULL,
	"kind" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "layouts_pack_kind_chk" CHECK ("packs"."layouts"."pack_kind" in ('quote', 'booking')),
	CONSTRAINT "layouts_details_object_chk" CHECK (jsonb_typeof("packs"."layouts"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "packs"."object_defs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pack_kind" text NOT NULL,
	"pack_id" text NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "object_defs_kind_chk" CHECK ("packs"."object_defs"."pack_kind" in ('quote', 'booking')),
	CONSTRAINT "object_defs_details_object_chk" CHECK (jsonb_typeof("packs"."object_defs"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "packs"."org_packs" (
	"org_id" text NOT NULL,
	"pack_kind" text NOT NULL,
	"pack_id" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"installed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "org_packs_kind_chk" CHECK ("packs"."org_packs"."pack_kind" in ('quote', 'booking'))
);
--> statement-breakpoint
CREATE TABLE "packs"."packs" (
	"kind" text NOT NULL,
	"id" text NOT NULL,
	"label" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "packs_kind_id_pk" PRIMARY KEY("kind","id"),
	CONSTRAINT "packs_kind_chk" CHECK ("packs"."packs"."kind" in ('quote', 'booking')),
	CONSTRAINT "packs_details_object_chk" CHECK (jsonb_typeof("packs"."packs"."details") = 'object')
);
--> statement-breakpoint
ALTER TABLE "packs"."field_defs" ADD CONSTRAINT "field_defs_object_def_id_object_defs_id_fk" FOREIGN KEY ("object_def_id") REFERENCES "packs"."object_defs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packs"."layouts" ADD CONSTRAINT "layouts_pack_fk" FOREIGN KEY ("pack_kind","pack_id") REFERENCES "packs"."packs"("kind","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packs"."object_defs" ADD CONSTRAINT "object_defs_pack_fk" FOREIGN KEY ("pack_kind","pack_id") REFERENCES "packs"."packs"("kind","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packs"."org_packs" ADD CONSTRAINT "org_packs_pack_fk" FOREIGN KEY ("pack_kind","pack_id") REFERENCES "packs"."packs"("kind","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "field_defs_object_key_uidx" ON "packs"."field_defs" USING btree ("object_def_id","key");--> statement-breakpoint
CREATE INDEX "field_defs_object_def_id_idx" ON "packs"."field_defs" USING btree ("object_def_id");--> statement-breakpoint
CREATE UNIQUE INDEX "layouts_pack_key_uidx" ON "packs"."layouts" USING btree ("pack_kind","pack_id","key");--> statement-breakpoint
CREATE INDEX "layouts_pack_idx" ON "packs"."layouts" USING btree ("pack_kind","pack_id");--> statement-breakpoint
CREATE UNIQUE INDEX "object_defs_pack_key_uidx" ON "packs"."object_defs" USING btree ("pack_kind","pack_id","key");--> statement-breakpoint
CREATE INDEX "object_defs_pack_idx" ON "packs"."object_defs" USING btree ("pack_kind","pack_id");--> statement-breakpoint
CREATE UNIQUE INDEX "org_packs_org_kind_pack_uidx" ON "packs"."org_packs" USING btree ("org_id","pack_kind","pack_id");--> statement-breakpoint
CREATE INDEX "org_packs_org_id_idx" ON "packs"."org_packs" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "org_packs_pack_idx" ON "packs"."org_packs" USING btree ("pack_kind","pack_id");