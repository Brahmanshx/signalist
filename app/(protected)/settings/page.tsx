import { redirect } from "next/navigation";

import { EmailPreferencesForm } from "@/components/settings/email-preferences-form";
import { requireSession } from "@/lib/auth-session";
import {
  getAdminUpdatePreference,
} from "@/lib/services/admin-updates";
import { hasUserProfile } from "@/lib/services/user-profile";

export default async function SettingsPage() {
  const session = await requireSession();
  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  const adminUpdates = await getAdminUpdatePreference(session.user.id);

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-medium text-accent">Your account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-3 text-muted-foreground">
          Choose which optional emails you receive from Signalist.
        </p>
      </header>
      <section aria-labelledby="email-preferences-heading" className="space-y-4">
        <h2 className="text-xl font-semibold" id="email-preferences-heading">
          Email preferences
        </h2>
        <EmailPreferencesForm initialAdminUpdates={adminUpdates} />
      </section>
    </section>
  );
}
