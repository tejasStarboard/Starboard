CREATE SCHEMA "bookings";
--> statement-breakpoint
CREATE TABLE "bookings"."bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"quote_id" uuid NOT NULL,
	"mode" text NOT NULL,
	"carrier_slug" text NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"form" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_form_object_chk" CHECK (jsonb_typeof("bookings"."bookings"."form") = 'object')
);
--> statement-breakpoint
CREATE TABLE "bookings"."booking_amendments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"status" text NOT NULL,
	"form" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"reason" text,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_amendments_form_object_chk" CHECK (jsonb_typeof("bookings"."booking_amendments"."form") = 'object')
);
--> statement-breakpoint
ALTER TABLE "bookings"."bookings" ADD CONSTRAINT "bookings_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "quotes"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings"."booking_amendments" ADD CONSTRAINT "booking_amendments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "bookings"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_org_id_idx" ON "bookings"."bookings" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "bookings_quote_id_idx" ON "bookings"."bookings" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings"."bookings" USING btree ("org_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "booking_amendments_booking_revision_uidx" ON "bookings"."booking_amendments" USING btree ("booking_id","revision");--> statement-breakpoint
CREATE INDEX "booking_amendments_booking_id_idx" ON "bookings"."booking_amendments" USING btree ("booking_id");--> statement-breakpoint
DROP TABLE "quotes"."booking_request_lines" CASCADE;--> statement-breakpoint
DROP TABLE "quotes"."booking_requests" CASCADE;
