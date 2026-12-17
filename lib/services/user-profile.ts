import "server-only";

import { UserProfile } from "@/models/user-profile";
import { connectToDatabase } from "@/lib/db/mongoose";
import type { OnboardingInput } from "@/lib/validators/auth";

export async function saveUserProfile(
  userId: string,
  preferences: OnboardingInput,
): Promise<void> {
  await connectToDatabase();
  const { adminUpdates, ...profile } = preferences;

  await UserProfile.findOneAndUpdate(
    { userId },
    {
      $set: {
        ...profile,
        "emailPreferences.adminUpdates": adminUpdates,
      },
    },
    {
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  ).exec();
}

export async function hasUserProfile(userId: string): Promise<boolean> {
  await connectToDatabase();
  return Boolean(await UserProfile.exists({ userId }).exec());
}
