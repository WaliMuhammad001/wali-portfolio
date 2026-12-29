CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`day` text NOT NULL,
	`time` text NOT NULL,
	`resource` integer NOT NULL,
	`guests` integer NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slot` ON `appointments` (`owner`,`day`,`time`,`resource`) WHERE status <> 'Cancelled';