import { eq } from "drizzle-orm";
import { db } from "../../../../../db/client";
import {
  nutritionPlans,
  onboardingSessions,
  type OnboardingSession,
} from "../../../../../db/schema";

type GeneratedPlan = {
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  healthScore: number;
  targetWeightKg: number;
  summary: string;
};

type ResponseOutput = {
  output?: { type?: string; content?: { type?: string; text?: string }[] }[];
};

function getOutputText(response: ResponseOutput) {
  return response.output
    ?.filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .find((item) => item.type === "output_text")?.text;
}

function isValidPlan(value: unknown): value is GeneratedPlan {
  if (!value || typeof value !== "object") return false;
  const plan = value as Record<string, unknown>;
  return (
    Number.isInteger(plan.dailyCalories) && Number(plan.dailyCalories) >= 1000 && Number(plan.dailyCalories) <= 6000 &&
    Number.isInteger(plan.proteinGrams) && Number(plan.proteinGrams) > 0 && Number(plan.proteinGrams) <= 400 &&
    Number.isInteger(plan.carbsGrams) && Number(plan.carbsGrams) > 0 && Number(plan.carbsGrams) <= 800 &&
    Number.isInteger(plan.fatGrams) && Number(plan.fatGrams) > 0 && Number(plan.fatGrams) <= 250 &&
    Number.isInteger(plan.healthScore) && Number(plan.healthScore) >= 0 && Number(plan.healthScore) <= 100 &&
    typeof plan.targetWeightKg === "number" && Number.isFinite(plan.targetWeightKg) && plan.targetWeightKg >= 30 && plan.targetWeightKg <= 250 &&
    typeof plan.summary === "string" && plan.summary.length <= 500
  );
}

async function updateProgress(
  sessionId: string,
  progress: number,
  stage: string,
  checklist?: OnboardingSession["generationChecklist"],
) {
  await db
    .update(onboardingSessions)
    .set({
      generationStatus: "processing",
      generationProgress: progress,
      generationStage: stage,
      ...(checklist ? { generationChecklist: checklist } : {}),
      updatedAt: new Date(),
    })
    .where(eq(onboardingSessions.id, sessionId));
}

async function generatePlan(session: OnboardingSession): Promise<GeneratedPlan> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("AI generation is not configured on the server.");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-6.2-sol",
      store: false,
      instructions:
        "Create a practical daily nutrition target using the supplied onboarding profile. Return the exact structured fields requested. Keep the summary supportive and concise. Do not diagnose, promise outcomes, or provide medical advice. For users under 18, avoid weight-loss or weight-gain prescriptions and prefer a maintenance-oriented recommendation. Use whole-number calories and grams, a health score from 0 to 100, and a target weight in kilograms. Keep calorie and macro targets plausible for the person's size and activity. If goal is maintain, targetWeightKg should equal their current weight.",
      input: JSON.stringify({
        goal: session.goal,
        currentWeightKg: session.weightKg,
        heightCm: session.heightCm,
        age: session.age,
        sex: session.sex,
        activityLevel: session.activityLevel,
        pace: session.weightChangePace,
      }),
      text: {
        format: {
          type: "json_schema",
          name: "nutrition_plan",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: [
              "dailyCalories",
              "proteinGrams",
              "carbsGrams",
              "fatGrams",
              "healthScore",
              "targetWeightKg",
              "summary",
            ],
            properties: {
              dailyCalories: { type: "integer", minimum: 1000, maximum: 6000 },
              proteinGrams: { type: "integer", minimum: 1, maximum: 400 },
              carbsGrams: { type: "integer", minimum: 1, maximum: 800 },
              fatGrams: { type: "integer", minimum: 1, maximum: 250 },
              healthScore: { type: "integer", minimum: 0, maximum: 100 },
              targetWeightKg: { type: "number", minimum: 30, maximum: 250 },
              summary: { type: "string", maxLength: 500 },
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`AI request failed (${response.status}): ${details.slice(0, 300)}`);
  }

  const result = (await response.json()) as ResponseOutput;
  const outputText = getOutputText(result);
  if (!outputText) throw new Error("AI returned an empty plan.");
  const plan: unknown = JSON.parse(outputText);
  if (!isValidPlan(plan)) throw new Error("AI returned invalid plan values.");
  return plan;
}

export async function POST(
  _request: Request,
  { sessionId }: Record<string, string>,
) {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return Response.json({ error: "Invalid onboarding session." }, { status: 400 });
  }

  const [session] = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);
  if (!session) return Response.json({ error: "Plan not found." }, { status: 404 });
  if (session.generationStatus === "completed") return Response.json({ status: "completed" });
  if (session.generationStatus === "processing") return Response.json({ status: "processing" }, { status: 202 });
  if (!session.goal || !session.weightKg || !session.heightCm || !session.age || !session.sex || !session.activityLevel || !session.weightChangePace) {
    return Response.json({ error: "Your onboarding answers are incomplete." }, { status: 400 });
  }

  try {
    await db
      .update(onboardingSessions)
      .set({
        generationStatus: "processing",
        generationProgress: 8,
        generationStage: "Reviewing your answers...",
        generationStartedAt: new Date(),
        generationChecklist: { calories: false, carbs: false, protein: false, fats: false, healthScore: false },
        updatedAt: new Date(),
      })
      .where(eq(onboardingSessions.id, sessionId));

    await updateProgress(sessionId, 23, "Estimating your daily needs...");
    await updateProgress(sessionId, 42, "Balancing your macro targets...");
    const plan = await generatePlan(session);
    await updateProgress(sessionId, 82, "Finalizing your results...");
    await updateProgress(sessionId, 97, "Finalizing results...", {
      calories: true,
      carbs: true,
      protein: true,
      fats: true,
      healthScore: true,
    });

    await db
      .insert(nutritionPlans)
      .values({
        onboardingSessionId: sessionId,
        dailyCalories: plan.dailyCalories,
        proteinGrams: plan.proteinGrams,
        carbsGrams: plan.carbsGrams,
        fatGrams: plan.fatGrams,
        healthScore: plan.healthScore,
        targetWeightKg: plan.targetWeightKg,
        summary: plan.summary,
      })
      .onConflictDoUpdate({
        target: nutritionPlans.onboardingSessionId,
        set: {
          dailyCalories: plan.dailyCalories,
          proteinGrams: plan.proteinGrams,
          carbsGrams: plan.carbsGrams,
          fatGrams: plan.fatGrams,
          healthScore: plan.healthScore,
          targetWeightKg: plan.targetWeightKg,
          summary: plan.summary,
          updatedAt: new Date(),
        },
      });

    await db
      .update(onboardingSessions)
      .set({
        generationStatus: "completed",
        generationProgress: 100,
        generationStage: "Your plan is ready.",
        generationChecklist: { calories: true, carbs: true, protein: true, fats: true, healthScore: true },
        generationCompletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(onboardingSessions.id, sessionId));

    return Response.json({ status: "completed" });
  } catch (error) {
    await db
      .update(onboardingSessions)
      .set({
        generationStatus: "failed",
        generationStage: "We couldn’t finish your plan.",
        updatedAt: new Date(),
      })
      .where(eq(onboardingSessions.id, sessionId));
    return Response.json(
      { error: error instanceof Error ? error.message : "Could not generate your plan." },
      { status: 502 },
    );
  }
}
