import "server-only";

import type { Document } from "mongodb";
import mongoose from "mongoose";
import { z } from "zod";

import { connectToDatabase } from "@/lib/db/mongoose";

export async function getUserEmailAddress(userId: string): Promise<string> {
  await connectToDatabase();
  const user = await mongoose.connection
    .getClient()
    .db()
    .collection<{ _id: string; email?: unknown } & Document>("user")
    .findOne({ _id: userId }, { projection: { email: 1 } });
  const email = user?.email;
  if (typeof email !== "string" || !z.string().email().safeParse(email).success) {
    throw new Error(`Could not find a valid email address for user ${userId}`);
  }
  return email;
}
