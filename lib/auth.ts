import "server-only";

import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import mongoose from "mongoose";
import { nextCookies } from "better-auth/next-js";

import { connectToDatabase } from "@/lib/db/mongoose";
import { getEnv } from "@/lib/env";
import { inngest } from "@/lib/inngest/client";
import { userCreatedEvent } from "@/lib/inngest/events";

async function createAuth() {
  await connectToDatabase();

  const env = getEnv();
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("Missing required environment variable: BETTER_AUTH_SECRET");
  }

  const baseURL = env.BETTER_AUTH_URL ?? env.NEXT_PUBLIC_APP_URL;
  if (!baseURL) {
    throw new Error(
      "Set BETTER_AUTH_URL or NEXT_PUBLIC_APP_URL before using authentication",
    );
  }

  const client = mongoose.connection.getClient();
  const trustedOrigins = [
    env.BETTER_AUTH_URL,
    env.NEXT_PUBLIC_APP_URL,
  ].filter((origin): origin is string => Boolean(origin));

  return betterAuth({
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins,
    database: mongodbAdapter(client.db(), { client }),
    emailAndPassword: {
      enabled: true,
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await inngest.send(
              userCreatedEvent.create(
                {
                  userId: user.id,
                  email: user.email,
                  name: user.name,
                },
                { id: `user-created-${user.id}` },
              ),
            );
          },
        },
      },
    },
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          socialProviders: {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
            },
          },
        }
      : {}),
    plugins: [nextCookies()],
  });
}

type AuthInstance = Awaited<ReturnType<typeof createAuth>>;

type AuthCache = {
  instance: AuthInstance | null;
  promise: Promise<AuthInstance> | null;
};

declare global {
  var __signalistAuth: AuthCache | undefined;
}

const cache =
  globalThis.__signalistAuth ??
  (globalThis.__signalistAuth = { instance: null, promise: null });

export function getAuth(): Promise<AuthInstance> {
  if (cache.instance) {
    return Promise.resolve(cache.instance);
  }

  if (!cache.promise) {
    cache.promise = createAuth()
      .then((auth) => {
        cache.instance = auth;
        return auth;
      })
      .catch((error: unknown) => {
        cache.promise = null;
        throw error;
      });
  }

  return cache.promise;
}
