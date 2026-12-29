import { verifyToken } from "@clerk/backend";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "../../../../../db/client";
import { onboardingSessions, users } from "../../../../../db/schema";

export async function POST(
  request: Request,
  { sessionId }: Record<string, string>,
) {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return Response.json({ error: "Invalid onboarding session." }, { status: 400 });
  }

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return Response.json({ error: "Account sync is not configured on the server." }, { status: 503 });
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return Response.json({ error: "Sign in to save your plan." }, { status: 401 });

  let clerkUserId: string;
  try {
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub) throw new Error("Missing user id.");
    clerkUserId = claims.sub;
  } catch {
    return Response.json({ error: "Your sign-in session could not be verified." }, { status: 401 });
  }

  try {
    await db.insert(users).values({ clerkUserId }).onConflictDoNothing();

    const [claimed] = await db
      .update(onboardingSessions)
      .set({ clerkUserId, updatedAt: new Date() })
      .where(
        and(
          eq(onboardingSessions.id, sessionId),
          or(
            isNull(onboardingSessions.clerkUserId),
            eq(onboardingSessions.clerkUserId, clerkUserId),
          ),
        ),
      )
      .returning({ id: onboardingSessions.id });

    if (!claimed) {
      return Response.json(
        { error: "This onboarding plan is already linked to another account." },
        { status: 409 },
      );
    }

    return Response.json({ linked: true });
  } catch {
    return Response.json({ error: "Could not link your plan to your account." }, { status: 500 });
  }
}
