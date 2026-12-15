"use server";

import "server-only";

import { getServerSession } from "@/lib/auth-session";
import { saveUserProfile } from "@/lib/services/user-profile";
import { onboardingSchema } from "@/lib/validators/auth";

export async function saveOnboardingPreferences(input: unknown) {
  const result = onboardingSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      message: result.error.issues[0]?.message ?? "Check your preferences and try again.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to save your preferences.",
    };
  }

  await saveUserProfile(session.user.id, result.data);
  return { success: true };
}
