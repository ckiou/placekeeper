import { MarkdownArticle } from "@/components/site/markdown";
import { PageHeader, Section } from "@/components/site/section";

/** The privacy policy and terms of use: a heading, then the text from the CMS. */
export function LegalPage({
  intro,
  body,
}: {
  intro: { kicker: string; title: string; intro: string };
  body: { lastUpdated: string; body: string };
}) {
  return (
    <>
      <PageHeader kicker={intro.kicker} title={intro.title} intro={intro.intro} />
      <Section aria-label={intro.kicker} className="pt-14 sm:pt-20">
        <p className="text-sm text-muted-foreground">Last updated {body.lastUpdated}</p>
        <MarkdownArticle className="mt-8 max-w-3xl text-lg">{body.body}</MarkdownArticle>
      </Section>
    </>
  );
}
