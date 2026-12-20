CREATE SCHEMA "geodata";
--> statement-breakpoint
CREATE TABLE "geodata"."air_gateway_affinity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"iata_code" text,
	"weight" numeric(12, 6) DEFAULT '0' NOT NULL,
	"sent_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"normalized" text NOT NULL,
	"alias" text NOT NULL,
	"location_id" uuid NOT NULL,
	"country_code" text,
	"source" text NOT NULL,
	"weight" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."area_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" text NOT NULL,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."audit_findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"code" text,
	"kind" text NOT NULL,
	"severity" text DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."audit_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"release" text,
	"status" text DEFAULT 'running' NOT NULL,
	"summary" text
);
--> statement-breakpoint
CREATE TABLE "geodata"."boundaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" text NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"geom_geojson" text,
	"source" text NOT NULL,
	"source_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."carrier_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"carrier_slug" text NOT NULL,
	"location_id" uuid NOT NULL,
	"role" text NOT NULL,
	"source" text,
	"as_of" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."cluster_members" (
	"cluster_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"is_anchor" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."clusters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" text,
	"anchor_location_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."countries" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."learned_mappings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"vendor_key" text,
	"carrier_key" text,
	"printed_text" text NOT NULL,
	"normalized_text" text NOT NULL,
	"country_hint" text,
	"location_id" uuid NOT NULL,
	"confidence" numeric(5, 4),
	"hit_count" integer DEFAULT 1 NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source_run_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"iata_code" text,
	"kinds" text[] DEFAULT '{}'::text[] NOT NULL,
	"name" text NOT NULL,
	"name_ascii" text NOT NULL,
	"display_name" text,
	"city" text,
	"country_code" text NOT NULL,
	"country_name" text NOT NULL,
	"subdivision" text,
	"lat" double precision,
	"lng" double precision,
	"place_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "geodata_locations_details_object_chk" CHECK (jsonb_typeof("geodata"."locations"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "geodata"."places" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"country_code" text NOT NULL,
	"subdivision" text,
	"lat" double precision,
	"lng" double precision,
	"main_location_id" uuid NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "geodata_places_details_object_chk" CHECK (jsonb_typeof("geodata"."places"."details") = 'object')
);
--> statement-breakpoint
CREATE TABLE "geodata"."registry_snapshot" (
	"code" text PRIMARY KEY NOT NULL,
	"country_code" text NOT NULL,
	"name" text NOT NULL,
	"name_ascii" text,
	"subdivision" text,
	"status" text,
	"function_raw" text,
	"is_port" boolean DEFAULT false NOT NULL,
	"is_rail" boolean DEFAULT false NOT NULL,
	"is_road" boolean DEFAULT false NOT NULL,
	"is_air" boolean DEFAULT false NOT NULL,
	"is_multimodal" boolean DEFAULT false NOT NULL,
	"is_inland_water" boolean DEFAULT false NOT NULL,
	"iata" text,
	"lat" double precision,
	"lng" double precision,
	"release" text NOT NULL,
	"remarks" text
);
--> statement-breakpoint
CREATE TABLE "geodata"."review_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid,
	"place_id" uuid,
	"actor_user_id" text,
	"action" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geodata"."subdivisions" (
	"code" text PRIMARY KEY NOT NULL,
	"country_code" text NOT NULL,
	"name" text NOT NULL,
	"type" text
);
--> statement-breakpoint
ALTER TABLE "geodata"."air_gateway_affinity" ADD CONSTRAINT "air_gateway_affinity_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "auth"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."air_gateway_affinity" ADD CONSTRAINT "air_gateway_affinity_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."aliases" ADD CONSTRAINT "aliases_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."audit_findings" ADD CONSTRAINT "audit_findings_run_id_audit_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "geodata"."audit_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."carrier_points" ADD CONSTRAINT "carrier_points_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."cluster_members" ADD CONSTRAINT "cluster_members_cluster_id_clusters_id_fk" FOREIGN KEY ("cluster_id") REFERENCES "geodata"."clusters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."cluster_members" ADD CONSTRAINT "cluster_members_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."clusters" ADD CONSTRAINT "clusters_anchor_location_id_locations_id_fk" FOREIGN KEY ("anchor_location_id") REFERENCES "geodata"."locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."learned_mappings" ADD CONSTRAINT "learned_mappings_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "auth"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."learned_mappings" ADD CONSTRAINT "learned_mappings_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."locations" ADD CONSTRAINT "locations_country_code_countries_code_fk" FOREIGN KEY ("country_code") REFERENCES "geodata"."countries"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."places" ADD CONSTRAINT "places_country_code_countries_code_fk" FOREIGN KEY ("country_code") REFERENCES "geodata"."countries"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."places" ADD CONSTRAINT "places_main_location_id_locations_id_fk" FOREIGN KEY ("main_location_id") REFERENCES "geodata"."locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."review_events" ADD CONSTRAINT "review_events_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "geodata"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geodata"."subdivisions" ADD CONSTRAINT "subdivisions_country_code_countries_code_fk" FOREIGN KEY ("country_code") REFERENCES "geodata"."countries"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_air_gateway_affinity_org_loc_uidx" ON "geodata"."air_gateway_affinity" USING btree ("organization_id","location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_aliases_norm_country_loc_uidx" ON "geodata"."aliases" USING btree ("normalized","country_code","location_id");--> statement-breakpoint
CREATE INDEX "geodata_aliases_normalized_idx" ON "geodata"."aliases" USING btree ("normalized");--> statement-breakpoint
CREATE INDEX "geodata_aliases_location_id_idx" ON "geodata"."aliases" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_area_points_source_uidx" ON "geodata"."area_points" USING btree ("country_code","source","source_id");--> statement-breakpoint
CREATE INDEX "geodata_area_points_name_idx" ON "geodata"."area_points" USING btree ("country_code","name");--> statement-breakpoint
CREATE INDEX "geodata_audit_findings_run_id_idx" ON "geodata"."audit_findings" USING btree ("run_id");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_boundaries_country_kind_key_uidx" ON "geodata"."boundaries" USING btree ("country_code","kind","key");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_carrier_points_carrier_loc_uidx" ON "geodata"."carrier_points" USING btree ("carrier_slug","location_id");--> statement-breakpoint
CREATE INDEX "geodata_carrier_points_location_id_idx" ON "geodata"."carrier_points" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_cluster_members_uidx" ON "geodata"."cluster_members" USING btree ("cluster_id","location_id");--> statement-breakpoint
CREATE INDEX "geodata_learned_mappings_org_norm_idx" ON "geodata"."learned_mappings" USING btree ("organization_id","normalized_text");--> statement-breakpoint
CREATE INDEX "geodata_learned_mappings_location_id_idx" ON "geodata"."learned_mappings" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_locations_code_uidx" ON "geodata"."locations" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_locations_iata_uidx" ON "geodata"."locations" USING btree ("iata_code");--> statement-breakpoint
CREATE INDEX "geodata_locations_country_name_idx" ON "geodata"."locations" USING btree ("country_code","name_ascii");--> statement-breakpoint
CREATE INDEX "geodata_locations_city_idx" ON "geodata"."locations" USING btree ("city");--> statement-breakpoint
CREATE INDEX "geodata_locations_place_id_idx" ON "geodata"."locations" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "geodata_locations_active_idx" ON "geodata"."locations" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "geodata_locations_details_gin_idx" ON "geodata"."locations" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "geodata_places_main_location_uidx" ON "geodata"."places" USING btree ("main_location_id");--> statement-breakpoint
CREATE INDEX "geodata_places_country_name_idx" ON "geodata"."places" USING btree ("country_code","name");--> statement-breakpoint
CREATE INDEX "geodata_places_details_gin_idx" ON "geodata"."places" USING gin ("details" jsonb_path_ops);--> statement-breakpoint
CREATE INDEX "geodata_registry_snapshot_country_name_idx" ON "geodata"."registry_snapshot" USING btree ("country_code","name_ascii");--> statement-breakpoint
CREATE INDEX "geodata_review_events_location_id_idx" ON "geodata"."review_events" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "geodata_subdivisions_country_idx" ON "geodata"."subdivisions" USING btree ("country_code");