CREATE TABLE "food_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"clerk_user_id" text NOT NULL,
	"food_id" text NOT NULL,
	"name" text NOT NULL,
	"servings" real NOT NULL,
	"calories" real NOT NULL,
	"protein_grams" real NOT NULL,
	"carbs_grams" real NOT NULL,
	"fat_grams" real NOT NULL,
	"log_date" text NOT NULL,
	"logged_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "food_logs_user_date_idx" ON "food_logs" ("clerk_user_id","log_date");--> statement-breakpoint
ALTER TABLE "food_logs" ADD CONSTRAINT "food_logs_clerk_user_id_users_clerk_user_id_fkey" FOREIGN KEY ("clerk_user_id") REFERENCES "users"("clerk_user_id") ON DELETE CASCADE;