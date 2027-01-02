import { verifyToken } from "@clerk/backend";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { foodLogs, nutritionPlans, onboardingSessions, users } from "../../db/schema";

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
    const requestedDate = new URL(request.url).searchParams.get("date");
    const today = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
      ? requestedDate
      : new Date().toISOString().slice(0, 10);
    const [user] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);

    const [consumed] = await db
      .select({
        calories: sql<number>`coalesce(sum(${foodLogs.calories}), 0)::float8`,
        proteinGrams: sql<number>`coalesce(sum(${foodLogs.proteinGrams}), 0)::float8`,
        carbsGrams: sql<number>`coalesce(sum(${foodLogs.carbsGrams}), 0)::float8`,
        fatGrams: sql<number>`coalesce(sum(${foodLogs.fatGrams}), 0)::float8`,
      })
      .from(foodLogs)
      .where(and(eq(foodLogs.clerkUserId, clerkUserId), eq(foodLogs.logDate, today)));

    const loggedDates = await db
      .selectDistinct({ logDate: foodLogs.logDate })
      .from(foodLogs)
      .where(and(eq(foodLogs.clerkUserId, clerkUserId), lte(foodLogs.logDate, today)))
      .orderBy(desc(foodLogs.logDate))
      .limit(366);
    const loggedDateSet = new Set(loggedDates.map(({ logDate }) => logDate));
    const shiftDate = (date: string, amount: number) => {
      const shifted = new Date(`${date}T00:00:00.000Z`);
      shifted.setUTCDate(shifted.getUTCDate() + amount);
      return shifted.toISOString().slice(0, 10);
    };
    const streakStart = loggedDateSet.has(today) ? today : shiftDate(today, -1);
    let dayStreak = 0;
    while (loggedDateSet.has(shiftDate(streakStart, -dayStreak))) dayStreak += 1;
    const weekdayLabels = ["S", "M", "T", "W", "T", "F", "S"];
    const weekDays = Array.from({ length: 7 }, (_, index) => {
      const date = shiftDate(today, index - 6);
      const dayOfWeek = new Date(`${date}T00:00:00.000Z`).getUTCDay();
      return {
        label: weekdayLabels[dayOfWeek],
        logged: loggedDateSet.has(date),
      };
    });

    const recentItems = await db
      .select({
        id: foodLogs.id,
        name: foodLogs.name,
        servings: foodLogs.servings,
        calories: foodLogs.calories,
        proteinGrams: foodLogs.proteinGrams,
        carbsGrams: foodLogs.carbsGrams,
        fatGrams: foodLogs.fatGrams,
        imageUrl: foodLogs.imageUrl,
      })
      .from(foodLogs)
      .where(and(eq(foodLogs.clerkUserId, clerkUserId), eq(foodLogs.logDate, today)))
      .orderBy(desc(foodLogs.loggedAt))
      .limit(5);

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
      consumed,
      recentItems,
      dayStreak,
      weekDays,
    });
  } catch (error) {
    console.error("Could not load dashboard data:", error);
    return Response.json({ error: "Could not load your dashboard." }, { status: 500 });
  }
}
