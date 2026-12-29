import { db } from "../../../db/client";
import { onboardingSessions } from "../../../db/schema";

const goals = ["lose", "maintain", "gain"] as const;
const sexes = ["male", "female", "other"] as const;
const activities = ["sedentary", "moderate", "very_active"] as const;
const paces = ["gentle", "steady", "faster"] as const;

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    !goals.includes(body.goal as (typeof goals)[number]) ||
    !sexes.includes(body.sex as (typeof sexes)[number]) ||
    !activities.includes(body.activityLevel as (typeof activities)[number]) ||
    !paces.includes(body.weightChangePace as (typeof paces)[number]) ||
    !isNumberInRange(body.weightKg, 30, 250) ||
    !isNumberInRange(body.heightCm, 100, 230) ||
    !isNumberInRange(body.age, 13, 100)
  ) {
    return Response.json({ error: "Some onboarding answers are missing or invalid." }, { status: 400 });
  }

  try {
    const [session] = await db
      .insert(onboardingSessions)
      .values({
        goal: body.goal as (typeof goals)[number],
        weightKg: body.weightKg,
        heightCm: body.heightCm,
        age: body.age,
        sex: body.sex as (typeof sexes)[number],
        activityLevel: body.activityLevel as (typeof activities)[number],
        weightChangePace: body.weightChangePace as (typeof paces)[number],
        generationChecklist: {
          calories: false,
          carbs: false,
          protein: false,
          fats: false,
          healthScore: false,
        },
      })
      .returning({ id: onboardingSessions.id });

    return Response.json({ id: session.id }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save your onboarding answers." }, { status: 500 });
  }
}
