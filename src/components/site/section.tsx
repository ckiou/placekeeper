import { cn } from "@/lib/utils";

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)} {...props} />;
}

export function Section({ children, className, ...props }: React.ComponentProps<"section">) {
  return (
    <section className={cn("py-20 sm:py-28", className)} {...props}>
      <Container>{children}</Container>
    </section>
  );
}

/** Small muted label above a heading. */
export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-sm font-medium text-muted-foreground", className)}>{children}</p>;
}

export function SectionHeading({
  id,
  kicker,
  children,
  className,
}: {
  id?: string;
  kicker?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {kicker && <Kicker>{kicker}</Kicker>}
      <h2
        id={id}
        className="pk-section-title mt-3 max-w-3xl text-3xl font-medium tracking-tight text-balance sm:text-5xl sm:leading-[1.05]"
      >
        {children}
      </h2>
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  intro,
}: {
  kicker: string;
  title: string;
  intro: string;
}) {
  return (
    <Container className="pt-16 pb-4 sm:pt-28">
      <Kicker>{kicker}</Kicker>
      <h1 className="mt-4 max-w-4xl text-5xl font-medium tracking-tighter text-balance sm:text-7xl sm:leading-[1]">
        {title}
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">{intro}</p>
    </Container>
  );
}
