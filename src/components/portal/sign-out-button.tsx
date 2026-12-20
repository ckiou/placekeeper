import { LogOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} className={className}>
      <Button type="submit" variant="outline" size="sm" className={cn("w-full")}>
        <LogOutIcon aria-hidden="true" />
        Log out
      </Button>
    </form>
  );
}
