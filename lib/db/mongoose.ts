import "server-only";

import mongoose, { type Mongoose } from "mongoose";

import { getEnv } from "@/lib/env";

type MongooseCache = {
  connection: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

declare global {
  var __signalistMongoose: MongooseCache | undefined;
}

const cache =
  globalThis.__signalistMongoose ??
  (globalThis.__signalistMongoose = { connection: null, promise: null });

export async function connectToDatabase(): Promise<Mongoose> {
  if (cache.connection) {
    return cache.connection;
  }

  if (!cache.promise) {
    const { MONGODB_URI } = getEnv();
    if (!MONGODB_URI) {
      throw new Error("Missing required environment variable: MONGODB_URI");
    }

    cache.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 10_000,
      })
      .then((connection) => connection);
  }

  try {
    const connection = await cache.promise;
    cache.connection = connection;
    return connection;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
