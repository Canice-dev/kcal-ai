import { createClerkClient, verifyToken } from "@clerk/backend";
import { syncClerkUser } from "../../../db/users";

export async function POST(request: Request) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return Response.json({ error: "Account sync is not configured on the server." }, { status: 503 });
  }

  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return Response.json({ error: "Sign in to sync your account." }, { status: 401 });

  let clerkUserId: string;
  try {
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub) throw new Error("Missing user ID.");
    clerkUserId = claims.sub;
  } catch {
    return Response.json({ error: "Could not verify or sync your Clerk account." }, { status: 401 });
  }

  try {
    const clerk = createClerkClient({ secretKey });
    const user = await clerk.users.getUser(clerkUserId);
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

    await syncClerkUser({
      id: user.id,
      name: user.fullName ?? (fullName || null),
      email_addresses: user.emailAddresses.map((email) => ({
        id: email.id,
        email_address: email.emailAddress,
      })),
      primary_email_address_id: user.primaryEmailAddressId,
      image_url: user.imageUrl,
      created_at: user.createdAt,
    });
    return Response.json({ synced: true });
  } catch {
    return Response.json({ error: "Could not fetch and sync your Clerk profile." }, { status: 502 });
  }
}
