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

  const {
    foodId,
    name,
    servings,
    calories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    image,
    logDate,
  } = body;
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

  let imageUrl: string | null = null;
  if (image !== undefined && image !== null) {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      return Response.json(
        { error: "Meal photo storage is not configured." },
        { status: 503 },
      );
    }
    if (
      typeof image !== "string" ||
      image.length < 100 ||
      image.length > 12_000_000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image)
    ) {
      return Response.json({ error: "Meal photo is invalid." }, { status: 400 });
    }

    try {
      const safeName = name
        .trim()
        .toLocaleLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "meal";
      const uploadBody = new FormData();
      uploadBody.append("file", `data:image/jpeg;base64,${image}`);
      uploadBody.append("fileName", `${safeName}-${crypto.randomUUID()}.jpg`);
      uploadBody.append("folder", "/kcal-ai/meals");

      const uploadResponse = await fetch(
        "https://upload.imagekit.io/api/v1/files/upload",
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${btoa(`${privateKey}:`)}`,
          },
          body: uploadBody,
          signal: AbortSignal.timeout(30_000),
        },
      );
      const uploadResult = (await uploadResponse.json()) as {
        url?: unknown;
        message?: unknown;
      };
      if (!uploadResponse.ok || typeof uploadResult.url !== "string") {
        console.error("ImageKit meal upload failed:", uploadResult.message);
        return Response.json(
          { error: "Could not store the meal photo. Please try again." },
          { status: 502 },
        );
      }
      imageUrl = uploadResult.url;
    } catch (error) {
      console.error("ImageKit meal upload failed:", error);
      return Response.json(
        { error: "Could not store the meal photo. Please try again." },
        { status: 502 },
      );
    }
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
        imageUrl,
        logDate,
      })
      .returning({ id: foodLogs.id, name: foodLogs.name, calories: foodLogs.calories });
    return Response.json({ entry }, { status: 201 });
  } catch (error) {
    console.error("Could not save food log:", error);
    return Response.json({ error: "Could not save this food. Please try again." }, { status: 500 });
  }
}
