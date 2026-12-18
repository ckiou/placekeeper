"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { nav, site } from "@/content/site";
import { cn } from "@/lib/utils";

export function Wordmark() {
  return (
    <span className="flex items-center gap-1.5 text-base font-semibold tracking-tight">
      {/* Option D shows a coral sparkle in front of the name (preview only). */}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="pk-d-only size-5">
        <path
          d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"
          fill="#FF5B3A"
          stroke="#121212"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      {site.name}
      <span aria-hidden="true" className="pk-d-hide size-1.5 rounded-full bg-brand" />
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header data-site-header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="rounded-sm" aria-label={`${site.name} home`}>
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground",
                    isActive(item.href) && "text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/login"
            className="rounded-(--radius-button) px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Owner login
          </Link>
          <Button asChild size="sm" className="hidden h-9 px-4 sm:inline-flex">
            <Link href="/appraisal">Free appraisal</Link>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10 lg:hidden" aria-label="Open menu">
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full max-w-sm border-none">
              <SheetHeader className="px-6 pt-6">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <SheetDescription className="sr-only">Site navigation</SheetDescription>
                <Wordmark />
              </SheetHeader>
              <nav aria-label="Mobile" className="px-6 pt-6">
                <ul className="flex flex-col gap-1">
                  {[{ href: "/", label: "Home" }, ...nav].map((item) => (
                    <li key={item.href}>
                      <SheetClose asChild>
                        <Link
                          href={item.href}
                          aria-current={pathname === item.href ? "page" : undefined}
                          className="block py-2 text-3xl font-medium tracking-tight text-muted-foreground aria-[current=page]:text-foreground"
                        >
                          {item.label}
                        </Link>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-auto flex flex-col gap-3 p-6">
                <SheetClose asChild>
                  <Button asChild size="lg">
                    <Link href="/appraisal">Get a free appraisal</Link>
                  </Button>
                </SheetClose>
                <SheetClose asChild>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/login">Owner login</Link>
                  </Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
