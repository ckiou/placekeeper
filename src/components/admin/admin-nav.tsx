"use client";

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
] as const;

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
}

function NavLinks({ onNavigate }: { onNavigate?: boolean }) {
  const isActive = useIsActive();
  return (
    <ul className="grid gap-1">
      {adminNav.map(({ href, label, icon: Icon }) => {
        const link = (
          <Link
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-(--radius-button) border-2 border-transparent px-3 py-2 font-medium text-muted-foreground transition-colors hover:text-foreground",
              isActive(href) && "border-foreground bg-primary text-primary-foreground hover:text-primary-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Link>
        );
        return <li key={href}>{onNavigate ? <SheetClose asChild>{link}</SheetClose> : link}</li>;
      })}
    </ul>
  );
}

/** Desktop sidebar navigation. */
export function AdminSidebarNav() {
  return (
    <nav aria-label="Admin">
      <NavLinks />
    </nav>
  );
}

/** Mobile top bar with a menu sheet. `account` is the signed-in user's name and log out button. */
export function AdminMobileBar({ account }: { account: React.ReactNode }) {
  return (
    <div className="flex h-16 items-center justify-between border-b-2 border-foreground px-5 lg:hidden">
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
        <SheetContent side="right" className="w-72">
          <SheetHeader>
            <SheetTitle>Admin</SheetTitle>
            <SheetDescription className="sr-only">Admin portal navigation</SheetDescription>
          </SheetHeader>
          <nav aria-label="Admin" className="px-4">
            <NavLinks onNavigate />
          </nav>
          <div className="mt-auto p-4">{account}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
