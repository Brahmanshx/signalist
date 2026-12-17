import "server-only";

import { getUserEmailAddress } from "@/lib/services/account";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserProfile } from "@/models/user-profile";

export async function getAdminUpdateRecipientIds(): Promise<string[]> {
  await connectToDatabase();
  const profiles = await UserProfile.find({
    "emailPreferences.adminUpdates": true,
  })
    .select({ userId: 1, _id: 0 })
    .lean()
    .exec();
  return profiles.map((profile) => profile.userId);
}

export async function getAdminUpdatePreference(userId: string): Promise<boolean> {
  await connectToDatabase();
  const profile = await UserProfile.findOne({ userId })
    .select({ "emailPreferences.adminUpdates": 1, _id: 0 })
    .lean()
    .exec();
  return profile?.emailPreferences?.adminUpdates === true;
}

export async function getAdminUpdateRecipientEmail(
  userId: string,
): Promise<string | null> {
  if (!(await getAdminUpdatePreference(userId))) {
    return null;
  }

  return getUserEmailAddress(userId);
}

export async function setAdminUpdatePreference(
  userId: string,
  enabled: boolean,
): Promise<void> {
  await connectToDatabase();
  await UserProfile.updateOne(
    { userId },
    { $set: { "emailPreferences.adminUpdates": enabled } },
    { runValidators: true },
  ).exec();
}
