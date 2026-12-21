import type { Metadata } from "next";
import { Suspense } from "react";

import { MyDetailsForm, MyPayoutForm } from "@/components/owner/profile-forms";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { requireOwner } from "@/lib/auth/dal";
import { getMyMaskedPayout } from "@/lib/owners/portal-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

async function Profile() {
  const owner = await requireOwner();
  const supabase = await createClient();
  // RLS: an owner reads only their own profile and owner record.
  const [{ data: profile }, { data: account }, masked] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", owner.id).maybeSingle(),
    supabase.from("owners").select("display_name, legal_name, gst_registered").eq("id", owner.ownerId).maybeSingle(),
    getMyMaskedPayout(),
  ]);

  return (
    <>
      <PageTitle>Profile</PageTitle>
      <div className="mt-6 grid max-w-xl gap-6">
        <section aria-labelledby="you" className="rounded-(--radius-panel) bg-card p-5">
          <h2 id="you" className="text-xl font-semibold tracking-tight">
            You
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Login email: <span className="font-semibold break-all text-foreground">{owner.email}</span>
          </p>
          <div className="mt-5">
            <MyDetailsForm initialValues={{ fullName: profile?.full_name ?? "", phone: profile?.phone ?? "" }} />
          </div>
        </section>

        <section aria-labelledby="payouts" className="rounded-(--radius-panel) bg-card p-5">
          <h2 id="payouts" className="text-xl font-semibold tracking-tight">
            Payout details
          </h2>
          <div className="mt-5">
            <MyPayoutForm masked={masked} />
          </div>
        </section>

        <section aria-labelledby="account" className="rounded-(--radius-panel) bg-card p-5">
          <h2 id="account" className="text-xl font-semibold tracking-tight">
            Owner account
          </h2>
          <dl className="mt-4 grid gap-3">
            <div>
              <dt className="text-sm text-muted-foreground">Name on statements</dt>
              <dd className="font-semibold">{account?.legal_name ?? account?.display_name ?? owner.ownerName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">GST</dt>
              <dd className="font-semibold">{account?.gst_registered ? "Registered for GST" : "Not registered for GST"}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">To change these or your login email, contact PlaceKeeper.</p>
        </section>
      </div>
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
