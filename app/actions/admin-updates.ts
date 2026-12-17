"use server";

import "server-only";

import mongoose from "mongoose";

import { getServerSession } from "@/lib/auth-session";
import { getEnv, isAdminUserIdAllowed } from "@/lib/env";
import { inngest } from "@/lib/inngest/client";
import { adminAnnouncementPublishedEvent } from "@/lib/inngest/events";
import { publishAdminUpdateSchema } from "@/lib/validators/admin-updates";

type PublishAdminUpdateResult =
  | { success: true }
  | { success: false; message: string };

export async function publishAdminUpdateAction(
  input: unknown,
): Promise<PublishAdminUpdateResult> {
  const parsed = publishAdminUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid update.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in to publish an update.",
    };
  }
  if (!isAdminUserIdAllowed(session.user.id)) {
    return {
      success: false,
      message: "Only configured Signalist admins can publish updates.",
    };
  }

  const env = getEnv();
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) {
    return {
      success: false,
      message: "Configure all SMTP settings before sending admin updates.",
    };
  }
  if (
    env.INNGEST_DEV !== "1" &&
    (!env.INNGEST_EVENT_KEY || !env.INNGEST_SIGNING_KEY)
  ) {
    return {
      success: false,
      message: "Configure Inngest or enable INNGEST_DEV before publishing.",
    };
  }

  const announcementId = new mongoose.Types.ObjectId().toString();
  try {
    await inngest.send(
      adminAnnouncementPublishedEvent.create(
        {
          announcementId,
          title: parsed.data.title,
          body: parsed.data.body,
        },
        { id: `admin-announcement-${announcementId}` },
      ),
    );
    return { success: true };
  } catch (error) {
    console.error("Could not queue admin announcement.", {
      announcementId,
      adminUserId: session.user.id,
      error,
    });
    return {
      success: false,
      message: "The update could not be queued. Check Inngest and try again.",
    };
  }
}
