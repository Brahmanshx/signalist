import { notFound } from "next/navigation";

import { AdminUpdateForm } from "@/components/admin/admin-update-form";
import { requireSession } from "@/lib/auth-session";
import { isAdminUserIdAllowed } from "@/lib/env";

export default async function AdminUpdatesPage() {
  const session = await requireSession();
  if (!isAdminUserIdAllowed(session.user.id)) {
    notFound();
  }

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-medium text-accent">Admin tools</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Email announcement
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Write a product update for users who opted in. Delivery is queued in
          the background and sent individually.
        </p>
      </header>
      <AdminUpdateForm />
    </section>
  );
}
