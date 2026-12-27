CREATE TYPE "activity_level" AS ENUM('sedentary', 'moderate', 'very_active');--> statement-breakpoint
CREATE TYPE "onboarding_goal" AS ENUM('lose', 'maintain', 'gain');--> statement-breakpoint
CREATE TYPE "onboarding_sex" AS ENUM('male', 'female', 'other');--> statement-breakpoint
CREATE TYPE "plan_generation_status" AS ENUM('not_started', 'processing', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "weight_change_pace" AS ENUM('gentle', 'steady', 'faster');--> statement-breakpoint
CREATE TABLE "nutrition_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"onboarding_session_id" uuid NOT NULL UNIQUE,
	"daily_calories" integer NOT NULL,
	"protein_grams" integer NOT NULL,
	"carbs_grams" integer NOT NULL,
	"fat_grams" integer NOT NULL,
	"health_score" integer,
	"target_weight_kg" real,
	"summary" text,
	"ai_details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "onboarding_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"clerk_user_id" text,
	"goal" "onboarding_goal",
	"weight_kg" real,
	"height_cm" real,
	"age" integer,
	"sex" "onboarding_sex",
	"activity_level" "activity_level",
	"weight_change_pace" "weight_change_pace",
	"generation_status" "plan_generation_status" DEFAULT 'not_started'::"plan_generation_status" NOT NULL,
	"generation_progress" integer DEFAULT 0 NOT NULL,
	"generation_stage" text,
	"generation_checklist" jsonb,
	"generation_started_at" timestamp with time zone,
	"generation_completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "onboarding_sessions_clerk_user_id_idx" ON "onboarding_sessions" ("clerk_user_id");--> statement-breakpoint
ALTER TABLE "nutrition_plans" ADD CONSTRAINT "nutrition_plans_xfvJySF4jqAI_fkey" FOREIGN KEY ("onboarding_session_id") REFERENCES "onboarding_sessions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "onboarding_sessions" ADD CONSTRAINT "onboarding_sessions_clerk_user_id_users_clerk_user_id_fkey" FOREIGN KEY ("clerk_user_id") REFERENCES "users"("clerk_user_id") ON DELETE SET NULL;