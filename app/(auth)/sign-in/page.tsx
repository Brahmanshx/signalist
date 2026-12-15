import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SignInForm } from "@/components/auth/sign-in-form";
import { getServerSession } from "@/lib/auth-session";
import { getEnv } from "@/lib/env";

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground" role="status">
          Preparing sign in…
        </p>
      }
    >
      <SignInContent />
    </Suspense>
  );
}

async function SignInContent() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }

  const env = getEnv();

  return (
    <SignInForm
      googleEnabled={Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)}
    />
  );
}
