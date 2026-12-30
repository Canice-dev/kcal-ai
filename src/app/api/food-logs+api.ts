import { verifyToken } from "@clerk/backend";
import { db } from "../../db/client";
import { foodLogs } from "../../db/schema";

function validLogDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function POST(request: Request) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return Response.json({ error: "Food logging is not configured." }, { status: 503 });

  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return Response.json({ error: "Sign in to log food." }, { status: 401 });

  let clerkUserId: string;
  try {
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub) throw new Error("Missing user ID.");
    clerkUserId = claims.sub;
  } catch {
    return Response.json({ error: "Your session could not be verified." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Food log data is invalid." }, { status: 400 });
  }

  const { foodId, name, servings, calories, proteinGrams, carbsGrams, fatGrams, logDate } = body;
  const numbers = [servings, calories, proteinGrams, carbsGrams, fatGrams];
  if (
    typeof foodId !== "string" || !foodId.trim() || foodId.length > 120 ||
    typeof name !== "string" || !name.trim() || name.length > 240 ||
    numbers.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0) ||
    typeof servings !== "number" || servings <= 0 || servings > 100 ||
    !validLogDate(logDate)
  ) {
    return Response.json({ error: "Food log data is invalid." }, { status: 400 });
  }

  try {
    const [entry] = await db
      .insert(foodLogs)
      .values({
        clerkUserId,
        foodId: foodId.trim(),
        name: name.trim(),
        servings: Number(servings),
        calories: Number(calories),
        proteinGrams: Number(proteinGrams),
        carbsGrams: Number(carbsGrams),
        fatGrams: Number(fatGrams),
        logDate,
      })
      .returning({ id: foodLogs.id, name: foodLogs.name, calories: foodLogs.calories });
    return Response.json({ entry }, { status: 201 });
  } catch (error) {
    console.error("Could not save food log:", error);
    return Response.json({ error: "Could not save this food. Please try again." }, { status: 500 });
  }
}
