"use server";

import "server-only";

import mongoose from "mongoose";

import { getServerSession } from "@/lib/auth-session";
import { alertCreatedEvent } from "@/lib/inngest/alert-events";
import { inngest } from "@/lib/inngest/client";
import { getEnv } from "@/lib/env";
import {
  deleteUserAlert,
  markNotificationRead,
} from "@/lib/services/alerts";
import {
  alertIdSchema,
  createAlertSchema,
} from "@/lib/validators/alerts";
import type { CreateAlertInput } from "@/lib/validators/alerts";

type ActionResult =
  | { success: true; alert?: CreateAlertInput & { id: string } }
  | { success: false; message: string };

export async function createPriceAlertAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = createAlertSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Enter valid alert details.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to create an alert.",
    };
  }

  if (!getEnv().FINNHUB_API_KEY) {
    return {
      success: false,
      message: "Price alerts require FINNHUB_API_KEY to be configured.",
    };
  }

  const alertId = new mongoose.Types.ObjectId().toString();
  const event = {
    ...parsed.data,
    alertId,
    userId: session.user.id,
    symbol: parsed.data.symbol.toUpperCase(),
  };

  try {
    await inngest.send(
      alertCreatedEvent.create(event, {
        id: `alert-created-${alertId}`,
      }),
    );
  } catch (error) {
    console.error("Could not enqueue price alert registration.", {
      alertId,
      error,
    });
    return {
      success: false,
      message: "The alert could not be queued. Please try again.",
    };
  }

  return {
    success: true,
    alert: {
      id: alertId,
      ...parsed.data,
      symbol: parsed.data.symbol.toUpperCase(),
    },
  };
}

export async function deletePriceAlertAction(
  rawAlertId: unknown,
): Promise<ActionResult> {
  const parsed = alertIdSchema.safeParse(rawAlertId);
  if (!parsed.success) {
    return { success: false, message: "Choose a valid alert." };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to manage alerts.",
    };
  }

  await deleteUserAlert(session.user.id, parsed.data);
  return { success: true };
}

export async function markNotificationReadAction(
  rawNotificationId: unknown,
): Promise<ActionResult> {
  const parsed = alertIdSchema.safeParse(rawNotificationId);
  if (!parsed.success) {
    return { success: false, message: "Choose a valid notification." };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to manage notifications.",
    };
  }

  await markNotificationRead(session.user.id, parsed.data);
  return { success: true };
}
