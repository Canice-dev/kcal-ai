const DATASET_URL = "https://datasets-server.huggingface.co/rows";
const DATASET_NAME = "Tinny-Robot/Nigerian-Foods";
const PAGE_SIZE = 100;

type DatasetRow = { row_idx?: number; row?: Record<string, unknown> };
type Food = {
  id: string;
  name: string;
  localName: string | null;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servingGrams: number;
};
type AiResponse = {
  output?: { type?: string; content?: { type?: string; text?: string }[] }[];
};

function outputText(response: AiResponse) {
  return response.output
    ?.flatMap((item) => item.content ?? [])
    .find((item) => item.type === "output_text")?.text;
}

function numeric(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

async function identify(image: string, estimate: boolean) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey)
    throw new Error("Food scanning is not configured on the server.");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-6.2-sol",
      store: false,
      instructions: estimate
        ? "Identify the prepared food in the image and estimate nutrition for 100 grams of edible food. Return conservative plausible values. If no food is clearly visible, set isFood false and use zero nutrition."
        : "Identify the main prepared food or meal visible. Return a short common food name suitable for searching a Nigerian food database. Do not estimate nutrition. If no food is clearly visible, set isFood false.",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: estimate
                ? "Estimate the food nutrition."
                : "What food is shown?",
            },
            {
              type: "input_image",
              image_url: `data:image/jpeg;base64,${image}`,
              detail: "low",
            },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: estimate ? "food_nutrition_estimate" : "food_identification",
          strict: true,
          schema: estimate
            ? {
                type: "object",
                additionalProperties: false,
                required: [
                  "isFood",
                  "name",
                  "calories",
                  "protein",
                  "carbs",
                  "fat",
                  "fiber",
                ],
                properties: {
                  isFood: { type: "boolean" },
                  name: { type: "string" },
                  calories: { type: "number", minimum: 0, maximum: 1000 },
                  protein: { type: "number", minimum: 0, maximum: 100 },
                  carbs: { type: "number", minimum: 0, maximum: 150 },
                  fat: { type: "number", minimum: 0, maximum: 100 },
                  fiber: { type: "number", minimum: 0, maximum: 100 },
                },
              }
            : {
                type: "object",
                additionalProperties: false,
                required: ["isFood", "name"],
                properties: {
                  isFood: { type: "boolean" },
                  name: { type: "string" },
                },
              },
        },
      },
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`Food scan failed (${response.status}).`);
  const text = outputText((await response.json()) as AiResponse);
  if (!text) throw new Error("AI returned no scan result.");
  return JSON.parse(text) as Record<string, unknown>;
}

async function findInDataset(name: string): Promise<Food | null> {
  let total = Number.POSITIVE_INFINITY;
  const candidates: Food[] = [];
  for (let offset = 0; offset < total; offset += PAGE_SIZE) {
    const url = new URL(DATASET_URL);
    url.searchParams.set("dataset", DATASET_NAME);
    url.searchParams.set("config", "default");
    url.searchParams.set("split", "train");
    url.searchParams.set("offset", String(offset));
    url.searchParams.set("length", String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok)
      throw new Error("The food database is temporarily unavailable.");
    const payload = (await response.json()) as {
      num_rows_total?: number;
      rows?: DatasetRow[];
    };
    const rows = payload.rows ?? [];
    total = payload.num_rows_total ?? offset + rows.length;
    for (const item of rows) {
      const row = item.row;
      if (!row) continue;
      const englishName = String(row.EnglishName ?? "").trim();
      const localName = String(row.LocalName ?? "").trim();
      const foodName = englishName || localName;
      if (!foodName) continue;
      candidates.push({
        id: String(row.Code ?? item.row_idx ?? offset),
        name: foodName,
        localName: localName || null,
        category: String(row.Category ?? "Nigerian food"),
        calories: numeric(row.ENERC_kcal),
        protein: numeric(row.PROTCNT_g),
        carbs: numeric(row.CHOCDF_g),
        fat: numeric(row.FATCE_g),
        fiber: numeric(row.FIB_g),
        servingGrams: 100,
      });
    }
    if (!rows.length) break;
  }
  const normalize = (value: string) =>
    value
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const query = normalize(name);
  return (
    candidates.find(
      (food) =>
        normalize(food.name) === query ||
        (food.localName && normalize(food.localName) === query),
    ) ??
    candidates.find(
      (food) =>
        normalize(food.name).includes(query) ||
        query.includes(normalize(food.name)),
    ) ??
    candidates.find(
      (food) =>
        food.localName &&
        (normalize(food.localName).includes(query) ||
          query.includes(normalize(food.localName))),
    ) ??
    null
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      image?: unknown;
      estimate?: unknown;
      name?: unknown;
    };
    if (
      typeof body.image !== "string" ||
      body.image.length < 100 ||
      body.image.length > 12_000_000
    ) {
      return Response.json(
        { error: "Choose a valid meal photo and try again." },
        { status: 400 },
      );
    }
    if (body.estimate === true) {
      const result = await identify(body.image, true);
      if (
        result.isFood !== true ||
        typeof result.name !== "string" ||
        !result.name.trim()
      ) {
        return Response.json(
          { error: "I could not identify a meal in that photo." },
          { status: 422 },
        );
      }
      return Response.json({
        food: {
          id: `estimated-${Date.now()}`,
          name: result.name.trim(),
          localName: null,
          category: "AI estimate",
          calories: numeric(result.calories),
          protein: numeric(result.protein),
          carbs: numeric(result.carbs),
          fat: numeric(result.fat),
          fiber: numeric(result.fiber),
          servingGrams: 100,
          estimated: true,
        },
      });
    }
    const result = await identify(body.image, false);
    if (
      result.isFood !== true ||
      typeof result.name !== "string" ||
      !result.name.trim()
    ) {
      return Response.json(
        { error: "I could not identify a meal in that photo." },
        { status: 422 },
      );
    }
    const identifiedName = result.name.trim();
    const food = await findInDataset(identifiedName);
    return Response.json({ identifiedName, food, found: food !== null });
  } catch (error) {
    console.error("Food scan failed:", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not scan this photo.",
      },
      { status: 502 },
    );
  }
}
