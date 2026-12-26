import { eq } from "drizzle-orm";
import { db } from "./client";
import { users } from "./schema";

export type ClerkUserForSync = {
  id: string;
  name?: string | null;
  email_addresses?: { id: string; email_address: string }[];
  primary_email_address_id?: string | null;
  image_url?: string | null;
  created_at?: number | null;
};

/** Upsert a user from a trusted Clerk webhook or another verified server call. */
export async function syncClerkUser(clerkUser: ClerkUserForSync) {
  const primaryEmail = clerkUser.email_addresses?.find(
    ({ id }) => id === clerkUser.primary_email_address_id,
  )?.email_address;
  await db
    .insert(users)
    .values({
      clerkUserId: clerkUser.id,
      email: primaryEmail ?? null,
      name: clerkUser.name ?? null,
      imageUrl: clerkUser.image_url ?? null,
      clerkCreatedAt: clerkUser.created_at
        ? new Date(clerkUser.created_at)
        : null,
    })
    .onConflictDoUpdate({
      target: users.clerkUserId,
      set: {
        email: primaryEmail ?? null,
        name: clerkUser.name ?? null,
        imageUrl: clerkUser.image_url ?? null,
        clerkCreatedAt: clerkUser.created_at
          ? new Date(clerkUser.created_at)
          : null,
        updatedAt: new Date(),
      },
    });
}

/** Remove the app row when Clerk reports that the identity was deleted. */
export async function deleteClerkUser(clerkUserId: string) {
  await db.delete(users).where(eq(users.clerkUserId, clerkUserId));
}
