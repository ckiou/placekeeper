import type { Metadata } from "next";

import { LegalPage } from "@/components/site/legal-page";
import { getPageContent } from "@/lib/content/get-content";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using the PlaceKeeper website and our free rental appraisals.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const { intro, body } = await getPageContent("terms");
  return <LegalPage intro={intro} body={body} />;
}
