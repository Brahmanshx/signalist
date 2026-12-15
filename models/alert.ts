import mongoose, { type HydratedDocument } from "mongoose";

const { Schema } = mongoose;

export const ALERT_CONDITIONS = ["above", "below"] as const;
export type AlertCondition = (typeof ALERT_CONDITIONS)[number];

export const ALERT_FREQUENCIES = ["once", "daily", "always"] as const;
export type AlertFrequency = (typeof ALERT_FREQUENCIES)[number];

export interface AlertFields {
  userId: string;
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  frequency: AlertFrequency;
  active: boolean;
  lastTriggeredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const alertSchema = new Schema<AlertFields>(
  {
    userId: { type: String, required: true, trim: true },
    symbol: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 32,
    },
    condition: { type: String, enum: ALERT_CONDITIONS, required: true },
    targetPrice: { type: Number, required: true, min: 0.00000001 },
    frequency: {
      type: String,
      enum: ALERT_FREQUENCIES,
      required: true,
      default: "once",
    },
    active: { type: Boolean, required: true, default: true },
    lastTriggeredAt: { type: Date, default: null },
  },
  {
    collection: "alerts",
    timestamps: true,
  },
);

alertSchema.index(
  { active: 1, symbol: 1 },
  { name: "alert_active_symbol" },
);
alertSchema.index(
  { userId: 1, createdAt: -1 },
  { name: "alert_user_created_at" },
);

export type AlertDocument = HydratedDocument<AlertFields>;

export const Alert =
  mongoose.models.Alert ?? mongoose.model<AlertFields>("Alert", alertSchema);
