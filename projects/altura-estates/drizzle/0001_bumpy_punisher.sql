CREATE TABLE `catalog` (
	`scope` text NOT NULL,
	`item` integer NOT NULL,
	`price` integer NOT NULL,
	`description` text NOT NULL,
	`available` integer NOT NULL,
	`version` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_key` ON `catalog` (`scope`,`item`);--> statement-breakpoint
ALTER TABLE `appointments` ADD `customer` text;--> statement-breakpoint
ALTER TABLE `appointments` ADD `contact` text;--> statement-breakpoint
ALTER TABLE `appointments` ADD `note` text;--> statement-breakpoint
ALTER TABLE `appointments` ADD `selection` text;--> statement-breakpoint
ALTER TABLE `appointments` ADD `log` text;