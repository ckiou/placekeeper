import type { Metadata } from "next";

import { LegalPage } from "@/components/site/legal-page";
import { getPageContent } from "@/lib/content/get-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "How PlaceKeeper collects, uses, stores and shares personal information under the Privacy Act 2020.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const { intro, body } = await getPageContent("privacy");
  return <LegalPage intro={intro} body={body} />;
}
