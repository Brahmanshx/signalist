"use server";

import "server-only";

import { z } from "zod";

import { getServerSession } from "@/lib/auth-session";
import { setAdminUpdatePreference } from "@/lib/services/admin-updates";

const adminUpdatePreferenceSchema = z.object({
  enabled: z.boolean(),
});

type UpdateAdminPreferenceResult =
  | { success: true }
  | { success: false; message: string };

export async function updateAdminUpdatePreferenceAction(
  input: unknown,
): Promise<UpdateAdminPreferenceResult> {
  const parsed = adminUpdatePreferenceSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Choose a valid email preference." };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to update preferences.",
    };
  }

  await setAdminUpdatePreference(session.user.id, parsed.data.enabled);
  return { success: true };
}
