import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SignUpForm } from "@/components/auth/sign-up-form";
import { getServerSession } from "@/lib/auth-session";

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground" role="status">
          Preparing account setup…
        </p>
      }
    >
      <SignUpContent />
    </Suspense>
  );
}

async function SignUpContent() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }

  return <SignUpForm />;
}
