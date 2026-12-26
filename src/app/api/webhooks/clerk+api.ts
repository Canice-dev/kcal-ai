import { verifyWebhook } from "@clerk/backend/webhooks";
import {
  deleteClerkUser,
  syncClerkUser,
} from "../../../db/users";

export async function POST(request: Request) {
  let event;

  try {
    event = await verifyWebhook(request);
  } catch {
    return Response.json({ error: "Invalid Clerk webhook signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "user.created":
      case "user.updated":
        await syncClerkUser({
          id: event.data.id,
          name: event.data.first_name,
          email_addresses: event.data.email_addresses,
          primary_email_address_id: event.data.primary_email_address_id,
          image_url: event.data.image_url,
          created_at: event.data.created_at,
        });
        break;
      case "user.deleted":
        if (event.data.id) await deleteClerkUser(event.data.id);
        break;
      default:
        return Response.json({ received: true, ignored: true });
    }

    return Response.json({ received: true });
  } catch {
    // A 5xx lets Clerk retry transient database failures.
    return Response.json({ error: "Could not sync Clerk user." }, { status: 500 });
  }
}
