import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon, BookOpenIcon, FileTextIcon, PhoneIcon } from "lucide-react";

import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getDraftCounts } from "@/lib/content/admin-data";
import { pages } from "@/lib/content/sections";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Website" };

async function Content() {
  await requireAdmin();
  const supabase = await createClient();
  const [drafts, { count: postCount }, { data: settings }] = await Promise.all([
    getDraftCounts(),
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("site_settings").select("organisation_id").maybeSingle(),
  ]);

  return (
    <div className="mt-8 grid gap-8">
      <section aria-labelledby="pages-heading">
        <h2 id="pages-heading" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <FileTextIcon aria-hidden="true" className="size-5" /> Page text
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {pages.map((p) => (
            <li key={p.key}>
              <Link
                href={`/admin/website/pages/${p.key}`}
                className="flex items-center justify-between gap-3 rounded-(--radius-panel) border bg-card p-5 hover:bg-secondary"
              >
                <span>
                  <span className="block font-semibold">{p.label}</span>
                  <span className="block text-sm text-muted-foreground">
                    {drafts[p.key]
                      ? `${drafts[p.key]} section${drafts[p.key] === 1 ? "" : "s"} with unpublished changes`
                      : "Everything published"}
                  </span>
                </span>
                <ArrowRightIcon aria-hidden="true" className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/admin/website/guides"
          className="flex items-center justify-between gap-3 rounded-(--radius-panel) border bg-card p-5 hover:bg-secondary"
        >
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <BookOpenIcon aria-hidden="true" className="size-5" /> Guides
            </span>
            <span className="block text-sm text-muted-foreground">
              {postCount ?? 0} guide{postCount === 1 ? "" : "s"}: blog posts and local guides
            </span>
          </span>
          <ArrowRightIcon aria-hidden="true" className="size-5 shrink-0" />
        </Link>
        <Link
          href="/admin/website/contact"
          className="flex items-center justify-between gap-3 rounded-(--radius-panel) border bg-card p-5 hover:bg-secondary"
        >
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <PhoneIcon aria-hidden="true" className="size-5" /> Contact details
            </span>
            <span className="block text-sm text-muted-foreground">
              {settings ? "Email, phone, hours and tagline" : "Still showing the placeholder details"}
            </span>
          </span>
          <ArrowRightIcon aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle description="Edit the public website. Changes stay private until you publish them.">
        Website
      </PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
