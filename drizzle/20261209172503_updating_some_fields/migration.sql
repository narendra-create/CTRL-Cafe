ALTER TABLE "available_games" ADD COLUMN "rawgGameId" text;--> statement-breakpoint
ALTER TABLE "available_games" ALTER COLUMN "game_genre" SET DEFAULT '{}'::text[];--> statement-breakpoint
ALTER TABLE "available_games" ALTER COLUMN "game_genre" SET NOT NULL;