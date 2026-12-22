import { afterAll, describe, expect, it } from "vitest";

import { affected, anon, as, asUser, closePool, errorCode, ids, rows } from "./db";

/** Team users: who may turn an admin's access off, and that it takes effect at once. */

const admin = asUser(ids.admin);
const owner1 = asUser(ids.owner1User);
const secondId = "00000000-0000-4000-8000-0000000000a2";
const second = asUser(secondId);

const INSUFFICIENT_PRIVILEGE = "42501";
const CHECK_VIOLATION = "23514";

/** A second admin with a session, as Supabase Auth would create them. */
const addSecond = `
  insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, invited_at)
  values ('00000000-0000-0000-0000-000000000000', '${secondId}', 'authenticated', 'authenticated', 'second@example.test',
    '{"role":"admin","organisation_id":"${ids.org}","full_name":"Second Admin"}'::jsonb, now());
  insert into auth.sessions (id, user_id, created_at, updated_at) values (gen_random_uuid(), '${secondId}', now(), now());`;
const addSecondOff = `${addSecond}
  update public.profiles set deactivated_at = now() where id = '${secondId}';`;

const turnOff = "update public.profiles set deactivated_at = now() where id = $1";

afterAll(closePool);

describe("turning access off and on", () => {
  it("an admin turns another admin off, which bans the login and ends its sessions, and back on", async () => {
    await as(
      admin,
      async (c) => {
        const login = async () => {
          await c.query("reset role");
          const { rows: found } = await c.query(
            `select banned_until > now() + interval '1 year' as banned,
                    (select count(*)::int from auth.sessions s where s.user_id = u.id) as sessions
             from auth.users u where id = $1`,
            [secondId],
          );
          await c.query("set local role authenticated");
          return found[0];
        };
        expect(await login()).toEqual({ banned: null, sessions: 1 });
        expect((await c.query(turnOff, [secondId])).rowCount).toBe(1);
        expect(await login()).toEqual({ banned: true, sessions: 0 });
        await c.query("update public.profiles set deactivated_at = null where id = $1", [secondId]);
        expect(await login()).toEqual({ banned: null, sessions: 0 });
      },
      addSecond,
    );
  });

  it("a turned-off admin reads and changes nothing, even with a token that hasn't expired", async () => {
    await as(
      second,
      async (c) => {
        for (const table of ["properties", "bookings", "owners", "leads", "organisations", "property_access", "storage.objects"]) {
          const name = table.includes(".") ? table : `public.${table}`;
          expect((await c.query(`select 1 from ${name}`)).rowCount, table).toBe(0);
        }
        // Only their own profile, which is how the app knows to sign them out.
        expect((await c.query("select id from public.profiles")).rows).toEqual([{ id: secondId }]);
        expect((await c.query("select * from public.team_login_status()")).rowCount).toBe(0);
        expect((await c.query(turnOff, [ids.admin])).rowCount).toBe(0);
        expect((await c.query("update public.properties set name = 'x'")).rowCount).toBe(0);
      },
      addSecondOff,
    );
  });

  it("a turned-off admin can't turn themselves back on", async () => {
    const attempt = as(second, (c) => c.query("update public.profiles set deactivated_at = null where id = $1", [secondId]), addSecondOff);
    await expect(attempt).rejects.toMatchObject({ code: INSUFFICIENT_PRIVILEGE });
  });

  it("nobody can turn their own access off, so one admin always remains", async () => {
    expect(await errorCode(admin, turnOff, [ids.admin])).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("owners can't turn anyone off, and owner logins can't be turned off here", async () => {
    expect(await affected(owner1, turnOff, [ids.admin])).toBe(0);
    expect(await errorCode(owner1, turnOff, [ids.owner1User])).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(admin, turnOff, [ids.owner1User])).toBe(CHECK_VIOLATION);
  });
});

describe("team login status", () => {
  it("shows admins the team's logins, not owners'", async () => {
    const seen = await as(admin, async (c) => (await c.query("select user_id from public.team_login_status() order by 1")).rows, addSecond);
    expect(seen).toEqual([{ user_id: ids.admin }, { user_id: secondId }]);
  });

  it("shows owners and the public nothing", async () => {
    expect(await rows(owner1, "select * from public.team_login_status()")).toEqual([]);
    expect(await errorCode(anon, "select * from public.team_login_status()")).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
