CREATE SCHEMA "email_sync";
--> statement-breakpoint
CREATE TABLE "email_sync"."email_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"notification_id" uuid,
	"provider_message_id" text,
	"subject" text,
	"from_address" text,
	"from_name" text,
	"received_at" timestamp with time zone,
	"body_preview" text,
	"storage_key" text,
	"quote_id" uuid,
	"rfq_id" uuid,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_sync"."inbound_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"subscription_id" text,
	"change_type" text,
	"resource" text,
	"resource_data" jsonb,
	"client_state_ok" text,
	"status" text DEFAULT 'received' NOT NULL,
	"job_id" text,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "email_sync"."mailboxes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"provider" text DEFAULT 'ms_graph' NOT NULL,
	"email_address" text NOT NULL,
	"client_state" text NOT NULL,
	"owner_user_id" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_sync"."email_messages" ADD CONSTRAINT "email_messages_mailbox_id_mailboxes_id_fk" FOREIGN KEY ("mailbox_id") REFERENCES "email_sync"."mailboxes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_sync"."email_messages" ADD CONSTRAINT "email_messages_notification_id_inbound_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "email_sync"."inbound_notifications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_sync"."inbound_notifications" ADD CONSTRAINT "inbound_notifications_mailbox_id_mailboxes_id_fk" FOREIGN KEY ("mailbox_id") REFERENCES "email_sync"."mailboxes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_messages_org_id_idx" ON "email_sync"."email_messages" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "email_messages_mailbox_id_idx" ON "email_sync"."email_messages" USING btree ("mailbox_id");--> statement-breakpoint
CREATE UNIQUE INDEX "email_messages_provider_msg_uidx" ON "email_sync"."email_messages" USING btree ("mailbox_id","provider_message_id");--> statement-breakpoint
CREATE INDEX "inbound_notifications_mailbox_id_idx" ON "email_sync"."inbound_notifications" USING btree ("mailbox_id");--> statement-breakpoint
CREATE INDEX "inbound_notifications_status_idx" ON "email_sync"."inbound_notifications" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "mailboxes_provider_email_uidx" ON "email_sync"."mailboxes" USING btree ("provider","email_address");--> statement-breakpoint
CREATE INDEX "mailboxes_org_id_idx" ON "email_sync"."mailboxes" USING btree ("org_id");