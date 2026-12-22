"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDaysIcon,
  FileTextIcon,
  HouseIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MenuIcon,
  PanelsTopLeftIcon,
  UserCogIcon,
  UsersIcon,
} from "lucide-react";

import { Wordmark } from "@/components/site/site-header";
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
import { cn } from "@/lib/utils";

export const adminNav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/admin/leads", label: "Leads", icon: InboxIcon },
  { href: "/admin/properties", label: "Properties", icon: HouseIcon },
  { href: "/admin/owners", label: "Owners", icon: UsersIcon },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDaysIcon },
  { href: "/admin/statements", label: "Statements", icon: FileTextIcon },
  { href: "/admin/website", label: "Website", icon: PanelsTopLeftIcon },
  { href: "/admin/users", label: "Users", icon: UserCogIcon },
] as const;

/** Extra content after a link's label, e.g. the new-leads count. Rendered on the server. */
export type NavBadges = Partial<Record<(typeof adminNav)[number]["href"], React.ReactNode>>;

function NavList({
  onNavigate,
  isActive,
  badges,
}: {
  onNavigate?: boolean;
  isActive: (href: string) => boolean;
  badges?: NavBadges;
}) {
  return (
    <ul className="grid gap-0.5">
      {adminNav.map(({ href, label, icon: Icon }) => {
        const link = (
          <Link
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 min-h-11 rounded-(--radius-button) px-2.5 py-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              isActive(href) && "bg-accent font-semibold text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
            {badges?.[href]}
          </Link>
        );
        return <li key={href}>{onNavigate ? <SheetClose asChild>{link}</SheetClose> : link}</li>;
      })}
    </ul>
  );
}

function ActiveNavList({ onNavigate, badges }: { onNavigate?: boolean; badges?: NavBadges }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return <NavList onNavigate={onNavigate} isActive={isActive} badges={badges} />;
}

/**
 * The current page is highlighted once the address is known. Behind <Suspense> so
 * pages with addresses only known at request time (e.g. /admin/website/guides/[id])
 * still get a prerendered shell.
 */
function NavLinks({ onNavigate, badges }: { onNavigate?: boolean; badges?: NavBadges }) {
  return (
    <Suspense fallback={<NavList onNavigate={onNavigate} isActive={() => false} badges={badges} />}>
      <ActiveNavList onNavigate={onNavigate} badges={badges} />
    </Suspense>
  );
}

/** Desktop sidebar navigation. */
export function AdminSidebarNav({ badges }: { badges?: NavBadges }) {
  return (
    <nav aria-label="Admin">
      <NavLinks badges={badges} />
    </nav>
  );
}

/** Mobile top bar with a menu sheet. `account` is the signed-in user's name and log out button. */
export function AdminMobileBar({ account, badges }: { account: React.ReactNode; badges?: NavBadges }) {
  return (
    <div data-admin-rail className="flex h-16 items-center justify-between px-5 lg:hidden">
      <Link href="/admin" className="rounded-sm" aria-label="PlaceKeeper admin dashboard">
        <Wordmark />
      </Link>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm">
            <MenuIcon aria-hidden="true" />
            Menu
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72" data-theme="admin" data-admin-rail>
          <SheetHeader>
            <SheetTitle>Admin</SheetTitle>
            <SheetDescription className="sr-only">Admin portal navigation</SheetDescription>
          </SheetHeader>
          <nav aria-label="Admin" className="px-4">
            <NavLinks onNavigate badges={badges} />
          </nav>
          <div className="mt-auto p-4">{account}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
