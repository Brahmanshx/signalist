import "server-only";

import { connectToDatabase } from "@/lib/db/mongoose";
import { Notification } from "@/models/notification";
import { UserProfile } from "@/models/user-profile";
import { Watchlist } from "@/models/watchlist";

export interface DailySummaryContext {
  userId: string;
  country: string;
  investmentGoals: string[];
  riskTolerance: string;
  preferredIndustry: string;
  watchlist: Array<{ symbol: string; company: string }>;
}

export async function getDailySummaryRecipientIds(): Promise<string[]> {
  await connectToDatabase();
  const profiles = await UserProfile.find({
    "emailPreferences.dailySummary": true,
  })
    .select({ userId: 1, _id: 0 })
    .lean()
    .exec();
  return profiles.map((profile) => profile.userId);
}

export async function getDailySummaryContext(
  userId: string,
): Promise<DailySummaryContext | null> {
  await connectToDatabase();
  const [profile, watchlist] = await Promise.all([
    UserProfile.findOne({ userId }).lean().exec(),
    Watchlist.find({ userId })
      .sort({ addedAt: -1 })
      .limit(10)
      .lean()
      .exec(),
  ]);
  if (!profile || !profile.emailPreferences?.dailySummary || watchlist.length === 0) {
    return null;
  }

  return {
    userId,
    country: profile.country,
    investmentGoals: profile.investmentGoals,
    riskTolerance: profile.riskTolerance,
    preferredIndustry: profile.preferredIndustry,
    watchlist: watchlist.map(({ symbol, company }) => ({ symbol, company })),
  };
}

export async function createDailySummaryNotification(
  userId: string,
  date: string,
  summary: string,
): Promise<void> {
  await connectToDatabase();
  const dedupeKey = `daily-summary:${userId}:${date}`;
  await Notification.updateOne(
    { userId, dedupeKey },
    {
      $setOnInsert: {
        userId,
        type: "summary",
        title: "Your daily market summary",
        body:
          summary.length > 1_950
            ? `${summary.slice(0, 1_947).trimEnd()}...`
            : summary,
        dedupeKey,
        read: false,
        createdAt: new Date(`${date}T08:00:00.000Z`),
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).exec();
}
