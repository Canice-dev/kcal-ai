type TokenGetter = () => Promise<string | null>;

export async function syncAuthenticatedUser(getToken: TokenGetter) {
  const token = await getToken();
  if (!token) throw new Error("Your sign-in session is not ready. Please try again.");

  const response = await fetch("/api/users/sync", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = (await response.json()) as { error?: string };
  if (!response.ok) {
    throw new Error(result.error ?? "Could not sync your account.");
  }
}

export async function claimOnboardingSession(
  sessionId: string | undefined,
  getToken: TokenGetter,
) {
  await syncAuthenticatedUser(getToken);
  if (!sessionId) return;

  const token = await getToken();
  if (!token) throw new Error("Your sign-in session is not ready. Please try again.");

  const response = await fetch(
    `/api/onboarding/sessions/${sessionId}/claim`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const result = (await response.json()) as { error?: string };
  if (!response.ok) {
    throw new Error(result.error ?? "Could not link your plan to your account.");
  }
}
