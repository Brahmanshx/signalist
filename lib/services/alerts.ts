import "server-only";

import mongoose from "mongoose";
import type { Document } from "mongodb";
import { z } from "zod";

import { Alert } from "@/models/alert";
import { Notification } from "@/models/notification";
import { connectToDatabase } from "@/lib/db/mongoose";
import type { AlertTriggeredEventData } from "@/lib/validators/alerts";
import type { UserAlert, UserNotification } from "@/types/alert";
import {
  alertCreatedEventSchema,
  alertIdSchema,
  type AlertCreatedEventData,
} from "@/lib/validators/alerts";

export async function registerAlert(
  rawEvent: AlertCreatedEventData,
): Promise<void> {
  const event = alertCreatedEventSchema.parse(rawEvent);
  await connectToDatabase();

  await Alert.updateOne(
    {
      _id: new mongoose.Types.ObjectId(event.alertId),
      userId: event.userId,
    },
    {
      $setOnInsert: {
        userId: event.userId,
        symbol: event.symbol.toUpperCase(),
        condition: event.condition,
        targetPrice: event.targetPrice,
        frequency: event.frequency,
        active: true,
        lastTriggeredAt: null,
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).exec();
}

export async function getUserAlerts(userId: string): Promise<UserAlert[]> {
  await connectToDatabase();
  const alerts = await Alert.find({ userId })
    .sort({ createdAt: -1 })
    .lean()
    .exec();

  return alerts.map((alert) => ({
    id: alert._id.toString(),
    symbol: alert.symbol,
    condition: alert.condition,
    targetPrice: alert.targetPrice,
    frequency: alert.frequency,
    active: alert.active,
    lastTriggeredAt: alert.lastTriggeredAt?.toISOString() ?? null,
    createdAt: alert.createdAt.toISOString(),
  }));
}

export async function deleteUserAlert(
  userId: string,
  rawAlertId: string,
): Promise<boolean> {
  const alertId = alertIdSchema.parse(rawAlertId);
  await connectToDatabase();
  const result = await Alert.deleteOne({
    _id: new mongoose.Types.ObjectId(alertId),
    userId,
  }).exec();
  return result.deletedCount > 0;
}

export async function getUserNotifications(
  userId: string,
): Promise<UserNotification[]> {
  await connectToDatabase();
  const notifications = await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean()
    .exec();

  return notifications.map((notification) => ({
    id: notification._id.toString(),
    type: notification.type,
    title: notification.title,
    body: notification.body,
    read: notification.read,
    createdAt: notification.createdAt.toISOString(),
  }));
}

export async function markNotificationRead(
  userId: string,
  rawNotificationId: string,
): Promise<boolean> {
  const notificationId = alertIdSchema.parse(rawNotificationId);
  await connectToDatabase();
  const result = await Notification.updateOne(
    { _id: new mongoose.Types.ObjectId(notificationId), userId },
    { $set: { read: true } },
  ).exec();
  return result.matchedCount > 0;
}

export async function getActiveAlertsForEvaluation(): Promise<
  Array<{
    id: string;
    userId: string;
    symbol: string;
    condition: "above" | "below";
    targetPrice: number;
    frequency: "once" | "daily" | "always";
    lastTriggeredAt: Date | null;
  }>
> {
  await connectToDatabase();
  const alerts = await Alert.find({ active: true })
    .select({
      userId: 1,
      symbol: 1,
      condition: 1,
      targetPrice: 1,
      frequency: 1,
      lastTriggeredAt: 1,
    })
    .lean()
    .exec();

  return alerts.map((alert) => ({
    id: alert._id.toString(),
    userId: alert.userId,
    symbol: alert.symbol,
    condition: alert.condition,
    targetPrice: alert.targetPrice,
    frequency: alert.frequency,
    lastTriggeredAt: alert.lastTriggeredAt,
  }));
}

export async function markAlertTriggered(
  event: AlertTriggeredEventData,
): Promise<void> {
  await connectToDatabase();

  const now = new Date(event.triggeredAt);
  const eligibility =
    event.frequency === "once"
      ? { lastTriggeredAt: null }
      : {
          $or: [
            { lastTriggeredAt: null },
            {
              lastTriggeredAt: {
                $lte: new Date(
                  now.getTime() -
                    (event.frequency === "daily" ? 24 * 60 : 55) * 60_000,
                ),
              },
            },
          ],
        };
  const update: {
    $set: { lastTriggeredAt: Date; active?: boolean };
  } = {
    $set: { lastTriggeredAt: now },
  };
  if (event.frequency === "once") {
    update.$set.active = false;
  }

  const result = await Alert.updateOne(
    {
      _id: new mongoose.Types.ObjectId(event.alertId),
      userId: event.userId,
      active: true,
      ...eligibility,
    },
    update,
  ).exec();

  if (result.matchedCount === 0) {
    console.info("Price alert was no longer eligible when it triggered.", {
      alertId: event.alertId,
      userId: event.userId,
    });
  }
}

export async function createPriceAlertNotification(
  event: AlertTriggeredEventData,
): Promise<void> {
  await connectToDatabase();
  const direction = event.condition === "above" ? "rose above" : "fell below";
  const title = `${event.symbol} price alert triggered`;
  const body = `${event.symbol} ${direction} ${event.targetPrice.toFixed(2)}. Current price: ${event.currentPrice.toFixed(2)} (stock quote currency).`;

  await Notification.updateOne(
    {
      userId: event.userId,
      dedupeKey: `price-alert:${event.alertId}:${event.triggeredAt}`,
    },
    {
      $setOnInsert: {
        userId: event.userId,
        type: "price_alert",
        title,
        body,
        dedupeKey: `price-alert:${event.alertId}:${event.triggeredAt}`,
        read: false,
        createdAt: new Date(event.triggeredAt),
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).exec();
}

export async function getAlertRecipientEmail(userId: string): Promise<string> {
  await connectToDatabase();
  const user = await mongoose.connection
    .getClient()
    .db()
    .collection<{ _id: string; email?: unknown } & Document>("user")
    .findOne({ _id: userId }, { projection: { email: 1 } });
  const email = user?.email;
  if (typeof email !== "string" || !z.string().email().safeParse(email).success) {
    throw new Error(`Could not find a valid email address for alert user ${userId}`);
  }
  return email;
}

export function isMarketOpenAt(date: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const weekday = parts.find((part) => part.type === "weekday")?.value;
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  return (
    (weekday === "Mon" ||
      weekday === "Tue" ||
      weekday === "Wed" ||
      weekday === "Thu" ||
      weekday === "Fri") &&
    Number.isInteger(hour) &&
    hour >= 10 &&
    hour < 16
  );
}

