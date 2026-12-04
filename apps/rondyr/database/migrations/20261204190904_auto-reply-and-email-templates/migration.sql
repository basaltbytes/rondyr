CREATE TABLE `auto_reply_sends` (
	`delivery_id` text PRIMARY KEY,
	`organization_id` text NOT NULL,
	`recipient_hash` text NOT NULL,
	`day` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_auto_reply_sends_delivery_id_deliveries_id_fk` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_auto_reply_sends_organization_id_organizations_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
ALTER TABLE `deliveries` ADD `render_snapshot` text;--> statement-breakpoint
ALTER TABLE `organizations` ADD `daily_auto_reply_limit` integer DEFAULT 100 NOT NULL;--> statement-breakpoint
CREATE INDEX `auto_reply_sends_recipient_day_idx` ON `auto_reply_sends` (`recipient_hash`,`day`);--> statement-breakpoint
CREATE INDEX `auto_reply_sends_org_day_idx` ON `auto_reply_sends` (`organization_id`,`day`);--> statement-breakpoint
CREATE UNIQUE INDEX `notification_targets_form_auto_reply_unique` ON `notification_targets` (`form_id`) WHERE "notification_targets"."type" = 'auto-reply';