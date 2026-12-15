import mongoose, { type HydratedDocument } from "mongoose";

const { Schema } = mongoose;

export const NOTIFICATION_TYPES = [
  "price_alert",
  "summary",
  "system",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationFields {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  dedupeKey?: string;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<NotificationFields>(
  {
    userId: { type: String, required: true, trim: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    dedupeKey: { type: String, trim: true, maxlength: 200 },
    read: { type: Boolean, required: true, default: false },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  {
    collection: "notifications",
    versionKey: false,
  },
);

notificationSchema.index(
  { userId: 1, createdAt: -1 },
  { name: "notification_user_created_at" },
);
notificationSchema.index(
  { userId: 1, read: 1, createdAt: -1 },
  { name: "notification_user_read_created_at" },
);
notificationSchema.index(
  { userId: 1, dedupeKey: 1 },
  {
    name: "notification_user_dedupe_key",
    unique: true,
    partialFilterExpression: { dedupeKey: { $type: "string" } },
  },
);

export type NotificationDocument = HydratedDocument<NotificationFields>;

export const Notification =
  mongoose.models.Notification ??
  mongoose.model<NotificationFields>("Notification", notificationSchema);
