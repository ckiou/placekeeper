import type { Metadata } from "next";

import { LegalPage } from "@/components/site/legal-page";
import { getPageContent } from "@/lib/content/get-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description:
    "The terms for using the PlaceKeeper website and our free rental appraisals.",
  path: "/terms",
});

export default async function TermsPage() {
  const { intro, body } = await getPageContent("terms");
  return <LegalPage intro={intro} body={body} />;
}
