import type { Metadata } from "next";
import { Suspense } from "react";

import { AppraisalForm } from "@/components/site/appraisal-form";
import { PageHeader, Section } from "@/components/site/section";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Get a rental appraisal",
  description:
    "Find out what your Taupō or Auckland holiday home could earn, with a free, no-obligation rental appraisal from a local team.",
  path: "/appraisal",
});

export default function AppraisalPage() {
  return (
    <>
      <PageHeader
        kicker="Free rental appraisal"
        title="What could your place earn?"
        intro="Tell us about your property. A local team member will come back within two working days with a realistic estimate of nights booked and income. It's free and there's no obligation."
      />
      <Section aria-label="Appraisal form" className="pt-14 sm:pt-20">
        <div className="max-w-2xl">
          <Suspense>
            <AppraisalForm />
          </Suspense>
        </div>
      </Section>
    </>
  );
}
