import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const onboardingGoal = pgEnum("onboarding_goal", [
  "lose",
  "maintain",
  "gain",
]);
export const onboardingSex = pgEnum("onboarding_sex", [
  "male",
  "female",
  "other",
]);
export const activityLevel = pgEnum("activity_level", [
  "sedentary",
  "moderate",
  "very_active",
]);
export const weightChangePace = pgEnum("weight_change_pace", [
  "gentle",
  "steady",
  "faster",
]);
export const planGenerationStatus = pgEnum("plan_generation_status", [
  "not_started",
  "processing",
  "completed",
  "failed",
]);

/** Clerk remains the identity provider; this row stores app-owned user data. */
export const users = pgTable("users", {
  clerkUserId: text("clerk_user_id").primaryKey(),
  email: text("email"),
  name: text("name"),
  imageUrl: text("image_url"),
  clerkCreatedAt: timestamp("clerk_created_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Captures answers before or after sign-in. Onboarding currently runs before
 * authentication, so a session may remain anonymous until it is claimed.
 */
export const onboardingSessions = pgTable(
  "onboarding_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id").references(() => users.clerkUserId, {
      onDelete: "set null",
    }),
    goal: onboardingGoal("goal"),
    weightKg: real("weight_kg"),
    heightCm: real("height_cm"),
    age: integer("age"),
    sex: onboardingSex("sex"),
    activityLevel: activityLevel("activity_level"),
    weightChangePace: weightChangePace("weight_change_pace"),
    generationStatus: planGenerationStatus("generation_status")
      .default("not_started")
      .notNull(),
    generationProgress: integer("generation_progress").default(0).notNull(),
    generationStage: text("generation_stage"),
    generationChecklist: jsonb("generation_checklist").$type<{
      calories: boolean;
      carbs: boolean;
      protein: boolean;
      fats: boolean;
      healthScore: boolean;
    }>(),
    generationStartedAt: timestamp("generation_started_at", {
      withTimezone: true,
    }),
    generationCompletedAt: timestamp("generation_completed_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("onboarding_sessions_clerk_user_id_idx").on(table.clerkUserId),
  ],
);

/** Structured recommendations rendered by the final plan screen. */
export const nutritionPlans = pgTable("nutrition_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  onboardingSessionId: uuid("onboarding_session_id")
    .notNull()
    .unique()
    .references(() => onboardingSessions.id, { onDelete: "cascade" }),
  dailyCalories: integer("daily_calories").notNull(),
  proteinGrams: integer("protein_grams").notNull(),
  carbsGrams: integer("carbs_grams").notNull(),
  fatGrams: integer("fat_grams").notNull(),
  healthScore: integer("health_score"),
  targetWeightKg: real("target_weight_kg"),
  summary: text("summary"),
  aiDetails: jsonb("ai_details").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** A point-in-time nutrition snapshot for a food added to a user's diary. */
export const foodLogs = pgTable(
  "food_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => users.clerkUserId, { onDelete: "cascade" }),
    foodId: text("food_id").notNull(),
    name: text("name").notNull(),
    servings: real("servings").notNull(),
    calories: real("calories").notNull(),
    proteinGrams: real("protein_grams").notNull(),
    carbsGrams: real("carbs_grams").notNull(),
    fatGrams: real("fat_grams").notNull(),
    imageUrl: text("image_url"),
    logDate: text("log_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("food_logs_user_date_idx").on(table.clerkUserId, table.logDate),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type OnboardingSession = typeof onboardingSessions.$inferSelect;
export type NewOnboardingSession = typeof onboardingSessions.$inferInsert;
export type NutritionPlan = typeof nutritionPlans.$inferSelect;
export type NewNutritionPlan = typeof nutritionPlans.$inferInsert;
export type FoodLog = typeof foodLogs.$inferSelect;
export type NewFoodLog = typeof foodLogs.$inferInsert;
