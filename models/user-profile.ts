import mongoose, { type HydratedDocument } from "mongoose";

const { Schema } = mongoose;

export const RISK_TOLERANCES = ["low", "moderate", "high"] as const;
export type RiskTolerance = (typeof RISK_TOLERANCES)[number];

export interface EmailPreferences {
  priceAlerts: boolean;
  dailySummary: boolean;
  weeklySummary: boolean;
  adminUpdates: boolean;
}

export interface UserProfileFields {
  userId: string;
  country: string;
  investmentGoals: string[];
  riskTolerance: RiskTolerance;
  preferredIndustry: string;
  emailPreferences: EmailPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const emailPreferencesSchema = new Schema<EmailPreferences>(
  {
    priceAlerts: { type: Boolean, default: true },
    dailySummary: { type: Boolean, default: true },
    weeklySummary: { type: Boolean, default: false },
    adminUpdates: { type: Boolean, default: false },
  },
  { _id: false },
);

const userProfileSchema = new Schema<UserProfileFields>(
  {
    userId: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    investmentGoals: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      required: true,
      validate: {
        validator: (goals: string[]) => goals.length > 0,
        message: "At least one investment goal is required",
      },
    },
    riskTolerance: {
      type: String,
      enum: RISK_TOLERANCES,
      required: true,
    },
    preferredIndustry: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    emailPreferences: {
      type: emailPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    collection: "user_profiles",
    timestamps: true,
  },
);

userProfileSchema.index(
  { userId: 1 },
  { unique: true, name: "user_profile_user_id_unique" },
);
userProfileSchema.index(
  { "emailPreferences.adminUpdates": 1 },
  {
    name: "user_profile_admin_updates_opt_in",
    partialFilterExpression: { "emailPreferences.adminUpdates": true },
  },
);

export type UserProfileDocument = HydratedDocument<UserProfileFields>;

export const UserProfile =
  mongoose.models.UserProfile ??
  mongoose.model<UserProfileFields>("UserProfile", userProfileSchema);
