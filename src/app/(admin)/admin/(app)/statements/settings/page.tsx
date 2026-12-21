import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { EditorSection } from "@/components/admin/form-field";
import { StatementSettingsForm } from "@/components/admin/statements/statement-controls";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { saveStatementSettings } from "@/lib/statements/admin-actions";
import { getStatementSettingsValues } from "@/lib/statements/admin-data";

export const metadata: Metadata = { title: "Statement settings" };

async function Content() {
  const admin = await requireAdmin();
  const values = await getStatementSettingsValues(admin.organisationId);
  return (
    <>
      <PageTitle description="Used by drafts and every statement issued from now on. Issued statements keep the settings they were issued with.">
        Statement settings
      </PageTitle>
      <div className="mt-8 grid max-w-3xl gap-8">
        <EditorSection
          id="gst"
          title="GST and footer"
          description={
            <>
              PlaceKeeper acts as a listing intermediary under the marketplace GST rules for short-stay accommodation.
              <strong> Have your accountant confirm this treatment and these rates before the first statement is issued.</strong>
            </>
          }
        >
          <StatementSettingsForm action={saveStatementSettings} initialValues={values} />
        </EditorSection>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <>
      <Link href="/admin/statements" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Statements
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
