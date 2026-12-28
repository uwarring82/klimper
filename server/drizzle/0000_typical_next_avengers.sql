CREATE TABLE `stories` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`body` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`rev` integer NOT NULL,
	`updated` integer NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
CREATE INDEX `shelf` ON `stories` (`owner`,`updated`);