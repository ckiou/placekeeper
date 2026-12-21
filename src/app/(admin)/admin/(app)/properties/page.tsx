import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "lucide-react";

import { type PropertyRow, PropertiesTable } from "@/components/admin/properties/properties-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { formatLocation } from "@/lib/properties/get-public";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Properties" };

async function Content() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("id, name, suburb, town, region, show_on_website, featured, archived_at, property_owners(owners(display_name))")
    .order("name")
    .limit(500);
  if (error) throw new Error("Couldn't load the properties.");

  const rows: PropertyRow[] = data.map((p) => ({
    id: p.id,
    name: p.name,
    location: formatLocation(p),
    owners: p.property_owners
      .map((o) => o.owners?.display_name)
      .filter(Boolean)
      .join(", "),
    onWebsite: p.show_on_website,
    featured: p.featured,
    archived: p.archived_at !== null,
  }));
  return <PropertiesTable rows={rows} />;
}

export default function Page() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Details, photos, fees, owners and booking links for each place.">Properties</PageTitle>
        <Button asChild>
          <Link href="/admin/properties/new">
            <PlusIcon aria-hidden="true" /> Add a property
          </Link>
        </Button>
      </div>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
