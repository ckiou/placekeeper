import type { Metadata } from "next";
import { Suspense } from "react";

import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { requireOwner } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Profile" };

async function Profile() {
  const owner = await requireOwner();
  return (
    <>
      <PageTitle>Profile</PageTitle>
      <dl className="mt-6 grid max-w-md gap-4 rounded-(--radius-panel) bg-card p-5">
        <div>
          <dt className="text-sm text-muted-foreground">Owner account</dt>
          <dd className="font-semibold">{owner.ownerName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Your name</dt>
          <dd className="font-semibold">{owner.fullName ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Login email</dt>
          <dd className="font-semibold break-all">{owner.email}</dd>
        </div>
      </dl>
      <p className="mt-4 max-w-md text-sm text-muted-foreground">
        To change these details or your bank account, contact PlaceKeeper. Editing them here arrives in Milestone 3.
      </p>
      <SignOutButton className="mt-6 max-w-40" />
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Profile />
    </Suspense>
  );
}
