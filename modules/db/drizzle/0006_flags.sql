CREATE SCHEMA "flags";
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
CREATE UNIQUE INDEX "flag_overrides_org_key_uidx" ON "flags"."flag_overrides" USING btree ("org_id","key");--> statement-breakpoint
CREATE INDEX "flag_overrides_org_id_idx" ON "flags"."flag_overrides" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "flags_enabled_idx" ON "flags"."flags" USING btree ("enabled");