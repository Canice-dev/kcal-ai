import { verifyToken } from "@clerk/backend";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { nutritionPlans, onboardingSessions, users } from "../../db/schema";

export async function GET(request: Request) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return Response.json({ error: "Dashboard is not configured." }, { status: 503 });
  }

  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return Response.json({ error: "Sign in to view your dashboard." }, { status: 401 });

  let clerkUserId: string;
  try {
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub) throw new Error("Missing user ID.");
    clerkUserId = claims.sub;
  } catch {
    return Response.json({ error: "Your session could not be verified." }, { status: 401 });
  }

  try {
    const [user] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);

    const [result] = await db
      .select({
        dailyCalories: nutritionPlans.dailyCalories,
        proteinGrams: nutritionPlans.proteinGrams,
        carbsGrams: nutritionPlans.carbsGrams,
        fatGrams: nutritionPlans.fatGrams,
        goal: onboardingSessions.goal,
      })
      .from(onboardingSessions)
      .innerJoin(nutritionPlans, eq(nutritionPlans.onboardingSessionId, onboardingSessions.id))
      .where(eq(onboardingSessions.clerkUserId, clerkUserId))
      .orderBy(desc(onboardingSessions.createdAt))
      .limit(1);

    return Response.json({
      name: user?.name ?? null,
      plan: result ?? null,
      consumed: { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 },
      recentItems: [],
    });
  } catch (error) {
    console.error("Could not load dashboard data:", error);
    return Response.json({ error: "Could not load your dashboard." }, { status: 500 });
  }
}
