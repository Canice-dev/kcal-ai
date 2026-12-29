import { eq } from "drizzle-orm";
import { db } from "../../../../db/client";
import { nutritionPlans, onboardingSessions } from "../../../../db/schema";

export async function GET(
  _request: Request,
  { sessionId }: Record<string, string>,
) {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return Response.json({ error: "Invalid onboarding session." }, { status: 400 });
  }

  try {
    const [session] = await db
      .select()
      .from(onboardingSessions)
      .where(eq(onboardingSessions.id, sessionId))
      .limit(1);
    if (!session) return Response.json({ error: "Plan not found." }, { status: 404 });

    const [plan] = await db
      .select()
      .from(nutritionPlans)
      .where(eq(nutritionPlans.onboardingSessionId, session.id))
      .limit(1);

    return Response.json({ session, plan: plan ?? null });
  } catch {
    return Response.json({ error: "Could not load your plan." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { sessionId }: Record<string, string>,
) {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return Response.json({ error: "Invalid onboarding session." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const activityLevels = ["sedentary", "moderate", "very_active"];
  const validRanges = [
    ["dailyCalories", 1000, 6000],
    ["proteinGrams", 1, 400],
    ["carbsGrams", 1, 800],
    ["fatGrams", 1, 250],
  ] as const;
  if (
    !activityLevels.includes(String(body.activityLevel)) ||
    !validRanges.every(([key, min, max]) => Number.isInteger(body[key]) && Number(body[key]) >= min && Number(body[key]) <= max) ||
    typeof body.weightKg !== "number" || !Number.isFinite(body.weightKg) || body.weightKg < 30 || body.weightKg > 250 ||
    typeof body.targetWeightKg !== "number" || !Number.isFinite(body.targetWeightKg) || body.targetWeightKg < 30 || body.targetWeightKg > 250
  ) {
    return Response.json({ error: "Plan values are invalid." }, { status: 400 });
  }

  try {
    const [session] = await db
      .select({ id: onboardingSessions.id })
      .from(onboardingSessions)
      .where(eq(onboardingSessions.id, sessionId))
      .limit(1);
    if (!session) return Response.json({ error: "Plan not found." }, { status: 404 });

    await db
      .update(onboardingSessions)
      .set({
        weightKg: body.weightKg,
        activityLevel: body.activityLevel as "sedentary" | "moderate" | "very_active",
        updatedAt: new Date(),
      })
      .where(eq(onboardingSessions.id, sessionId));
    await db
      .update(nutritionPlans)
      .set({
        dailyCalories: Number(body.dailyCalories),
        proteinGrams: Number(body.proteinGrams),
        carbsGrams: Number(body.carbsGrams),
        fatGrams: Number(body.fatGrams),
        targetWeightKg: body.targetWeightKg,
        updatedAt: new Date(),
      })
      .where(eq(nutritionPlans.onboardingSessionId, sessionId));

    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Could not save your plan changes." }, { status: 500 });
  }
}
