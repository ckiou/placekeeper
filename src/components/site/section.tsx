import { cn } from "@/lib/utils";

export function Section({
  children,
  className,
  tone = "white",
  ...props
}: React.ComponentProps<"section"> & { tone?: "white" | "sand" }) {
  return (
    <section
      className={cn(tone === "sand" ? "bg-sand" : "bg-white", "py-16 sm:py-20", className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
      <span aria-hidden="true" className="h-0.5 w-6 bg-coral" />
      {children}
    </p>
  );
}

export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro: string;
}) {
  return (
    <div className="border-b bg-sand">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{intro}</p>
      </div>
    </div>
  );
}
