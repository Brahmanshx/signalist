import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/auth/onboarding-form";
import { requireSession } from "@/lib/auth-session";
import { hasUserProfile } from "@/lib/services/user-profile";

export default async function OnboardingPage() {
  const session = await requireSession();

  if (await hasUserProfile(session.user.id)) {
    redirect("/dashboard");
  }

  return (
    <section className="mx-auto max-w-xl">
      <p className="text-sm font-medium text-accent">A more relevant signal</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Personalize your experience
      </h1>
      <p className="mb-6 mt-3 text-muted-foreground">
        Tell us what matters to you so Signalist can tailor your investing
        workspace.
      </p>
      <OnboardingForm />
    </section>
  );
}
