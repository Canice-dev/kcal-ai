const DATASET_URL = "https://datasets-server.huggingface.co/rows";
const DATASET_NAME = "Tinny-Robot/Nigerian-Foods";
const PAGE_SIZE = 100;

type DatasetRow = {
  row_idx?: number;
  row?: Record<string, unknown>;
};

function numeric(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export async function GET() {
  try {
    const foods: Record<string, unknown>[] = [];
    let total = Number.POSITIVE_INFINITY;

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
      if (!response.ok) {
        throw new Error(`Dataset request failed with status ${response.status}.`);
      }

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
        const name = englishName || localName;
        if (!name) continue;

        foods.push({
          id: String(row.Code ?? item.row_idx ?? foods.length),
          name,
          localName: localName || null,
          category: String(row.Category ?? "Nigerian food"),
          calories: numeric(row.ENERC_kcal),
          protein: numeric(row.PROTCNT_g),
          carbs: numeric(row.CHOCDF_g),
          fat: numeric(row.FATCE_g),
          fiber: numeric(row.FIB_g),
          facts: [
            { label: "Dietary Fiber", value: numeric(row.FIB_g), unit: "g" },
            { label: "Sodium", value: numeric(row.Na_mg), unit: "mg" },
            { label: "Potassium", value: numeric(row.K_mg), unit: "mg" },
            { label: "Calcium", value: numeric(row.Ca_mg), unit: "mg" },
            { label: "Iron", value: numeric(row.Fe_mg), unit: "mg" },
            { label: "Water", value: numeric(row.WATER_g), unit: "g" },
          ].filter((fact) => fact.value > 0),
          servingGrams: 100,
        });
      }

      if (rows.length === 0) break;
    }

    return Response.json({ foods, count: foods.length, servingBasis: "per 100 g" }, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch (error) {
    console.error("Could not load the Nigerian foods dataset:", error);
    return Response.json(
      { error: "The food database is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
