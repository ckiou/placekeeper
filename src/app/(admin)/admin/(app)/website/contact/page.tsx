import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { SettingsForm } from "@/components/admin/cms/settings-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { defaultSiteSettings } from "@/lib/content/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contact details" };

async function Content() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("contact_email, contact_phone, office_hours, tagline")
    .maybeSingle();

  return (
    <>
      {!data && (
        <p className="mt-6 max-w-xl rounded-lg bg-secondary p-3 text-sm">
          The website is still showing placeholder contact details. Enter the real ones and save.
        </p>
      )}
      <SettingsForm
        initialValues={{
          contactEmail: data?.contact_email ?? defaultSiteSettings.contactEmail,
          contactPhone: data?.contact_phone ?? defaultSiteSettings.contactPhone,
          officeHours: data?.office_hours ?? defaultSiteSettings.officeHours,
          tagline: data?.tagline ?? defaultSiteSettings.tagline,
        }}
      />
    </>
  );
}

export default function Page() {
  return (
    <>
      <Link
        href="/admin/website"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Website
      </Link>
      <PageTitle description="Shown in the website footer and on the contact page. Saving updates the website straight away.">
        Contact details
      </PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
