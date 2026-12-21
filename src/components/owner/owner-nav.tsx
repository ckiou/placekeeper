"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDaysIcon, FileTextIcon, HouseIcon, UserIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export const ownerNav = [
  { href: "/portal", label: "Home", icon: HouseIcon },
  { href: "/portal/bookings", label: "Bookings", icon: CalendarDaysIcon },
  { href: "/portal/statements", label: "Statements", icon: FileTextIcon },
  { href: "/portal/profile", label: "Profile", icon: UserIcon },
] as const;

type IsActive = (href: string) => boolean;

/**
 * Highlights the current page once the address is known. Behind <Suspense> so pages
 * with addresses only known at request time (e.g. /portal/properties/[id]) still get a
 * prerendered shell.
 */
function WithActive({ render }: { render: (isActive: IsActive) => React.ReactNode }) {
  return <Suspense fallback={render(() => false)}>{<Active render={render} />}</Suspense>;
}

function Active({ render }: { render: (isActive: IsActive) => React.ReactNode }) {
  const pathname = usePathname();
  // A property page belongs to Home.
  const home = pathname === "/portal" || pathname.startsWith("/portal/properties/");
  return render((href) => (href === "/portal" ? home : pathname === href || pathname.startsWith(`${href}/`)));
}

/** Desktop: links in the top bar. */
export function OwnerTopNav() {
  return <WithActive render={(isActive) => <TopNav isActive={isActive} />} />;
}

function TopNav({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Owner portal" className="hidden sm:block">
      <ul className="flex items-center gap-1">
        {ownerNav.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "rounded-(--radius-button) border-2 border-transparent px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                isActive(href) && "border-foreground bg-primary text-primary-foreground hover:text-primary-foreground",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Phones: a tab bar fixed to the bottom of the screen, within thumb reach. */
export function OwnerTabBar() {
  return <WithActive render={(isActive) => <TabBar isActive={isActive} />} />;
}

function TabBar({ isActive }: { isActive: IsActive }) {
  return (
    <nav
      aria-label="Owner portal"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-background pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <ul className="grid grid-cols-4">
        {ownerNav.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
                  active && "text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-12 items-center justify-center rounded-(--radius-button) border-2 border-transparent",
                    active && "border-foreground bg-primary text-primary-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
