import "server-only";

import { formatTimestampDateNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { userStatus, type UserStatus } from "@/lib/validation/users";

/** Admin reads of team users: logins with the admin role (RLS: admins only). */

export function userStatusLabel(status: UserStatus): string {
  if (status.kind === "off") return `Access off since ${formatTimestampDateNZ(status.since)}`;
  if (status.kind === "active") return "Active";
  if (status.kind === "invited") return `Invited ${formatTimestampDateNZ(status.invitedAt)}`;
  return "Not invited";
}

async function readUsers(id?: string) {
  const supabase = await createClient();
  let query = supabase.from("profiles").select("id, full_name, email, phone, deactivated_at").eq("role", "admin");
  if (id) query = query.eq("id", id);
  const [{ data, error }, { data: logins, error: loginsError }] = await Promise.all([
    query.order("full_name").limit(500),
    supabase.rpc("team_login_status"),
  ]);
  if (error || loginsError) throw new Error("Couldn't load the users.");

  const byId = new Map(logins.map((l) => [l.user_id, l]));
  return data.map((p) => {
    const login = byId.get(p.id);
    const status = userStatus({
      deactivatedAt: p.deactivated_at,
      invitedAt: login?.invited_at ?? null,
      confirmedAt: login?.confirmed_at ?? null,
      lastSignInAt: login?.last_sign_in_at ?? null,
    });
    return {
      id: p.id,
      name: p.full_name ?? p.email,
      email: p.email,
      status,
      statusLabel: userStatusLabel(status),
      lastSignInAt: login?.last_sign_in_at ?? null,
      details: { fullName: p.full_name ?? "", phone: p.phone ?? "", email: p.email },
    };
  });
}

export async function getUsersForAdmin() {
  return readUsers();
}

export async function getUserForAdmin(id: string) {
  return (await readUsers(id))[0] ?? null;
}
