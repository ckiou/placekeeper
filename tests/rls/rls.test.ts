import { afterAll, describe, expect, it } from "vitest";
import pg from "pg";
import { DB_URL, affected, anon, asUser, closePool, errorCode, ids, rows } from "./db";

/**
 * Proves the row-level security rules in docs/SCHEMA.md against the seeded local database.
 * Owner 1 owns Acacia Bay, Ponsonby and half of Kinloch. Owner 2 owns Nukuhau, Onetangi
 * and part of Takapuna. Owner 3 (no login) co-owns Kinloch and Takapuna.
 */

const owner1 = asUser(ids.owner1User);
const owner2 = asUser(ids.owner2User);
const admin = asUser(ids.admin);
const nobody = asUser("00000000-0000-4000-8000-0000000000ff"); // signed in, but no profile

const INSUFFICIENT_PRIVILEGE = "42501";

afterAll(closePool);

async function propertyIdsSeenBy(actor: typeof owner1) {
  const found = await rows<{ id: string }>(actor, "select id from public.properties order by id");
  return found.map((r) => r.id);
}

describe("owners only see their own data", () => {
  it("owner 1 sees exactly their three properties", async () => {
    expect(await propertyIdsSeenBy(owner1)).toEqual([ids.acaciaBay, ids.kinloch, ids.ponsonby]);
  });

  it("owner 2 sees none of owner 1's properties", async () => {
    const seen = await propertyIdsSeenBy(owner2);
    expect(seen).not.toContain(ids.acaciaBay);
    expect(seen).not.toContain(ids.ponsonby);
    expect(seen).not.toContain(ids.kinloch);
    expect(seen).toContain(ids.nukuhau);
  });

  it("owner 1 cannot read owner 2's property even by id, including unlisted ones", async () => {
    expect(await rows(owner1, "select * from public.properties where id = $1", [ids.nukuhau])).toEqual([]);
  });

  it("bookings and blocks are limited to the owner's properties", async () => {
    for (const table of ["bookings", "blocks", "channel_listings"]) {
      const seen = await rows<{ property_id: string }>(owner1, `select property_id from public.${table}`);
      expect(seen.length, table).toBeGreaterThan(0);
      for (const r of seen) {
        expect([ids.acaciaBay, ids.kinloch, ids.ponsonby], table).toContain(r.property_id);
      }
      const theirs = await rows(owner1, `select 1 from public.${table} where property_id = $1`, [ids.onetangi]);
      expect(theirs, table).toEqual([]);
    }
  });

  it("an owner sees only their own owners row and link rows", async () => {
    const owners = await rows<{ id: string }>(owner1, "select id from public.owners");
    expect(owners.map((r) => r.id)).toEqual([ids.owner1]);

    const links = await rows<{ owner_id: string }>(owner1, "select owner_id from public.property_owners");
    expect(new Set(links.map((r) => r.owner_id))).toEqual(new Set([ids.owner1]));
  });

  it("an owner cannot read another owner's private details", async () => {
    const seen = await rows<{ owner_id: string }>(owner1, "select owner_id from public.owner_private_details");
    for (const r of seen) expect(r.owner_id).toBe(ids.owner1);
    expect(
      await rows(owner1, "select * from public.owner_private_details where owner_id = $1", [ids.owner2]),
    ).toEqual([]);
  });

  it("an owner sees only their own profile", async () => {
    const seen = await rows<{ id: string }>(owner1, "select id from public.profiles");
    expect(seen.map((r) => r.id)).toEqual([ids.owner1User]);
  });
});

describe("owners cannot change data", () => {
  it("cannot insert a booking, even on their own property", async () => {
    const code = await errorCode(
      owner1,
      `insert into public.bookings (organisation_id, property_id, source, check_in, check_out)
       values ($1, $2, 'manual', '2027-05-01', '2027-05-03')`,
      [ids.org, ids.acaciaBay],
    );
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("cannot update or delete bookings, properties or blocks", async () => {
    expect(await affected(owner1, "update public.bookings set notes = 'x'")).toBe(0);
    expect(await affected(owner1, "delete from public.bookings")).toBe(0);
    expect(await affected(owner1, "update public.properties set name = 'x'")).toBe(0);
    expect(await affected(owner2, "delete from public.properties where id = $1", [ids.acaciaBay])).toBe(0);
    expect(await affected(owner1, "delete from public.blocks")).toBe(0);
  });

  it("cannot add themselves as an owner of someone else's property", async () => {
    const code = await errorCode(
      owner1,
      "insert into public.property_owners (property_id, owner_id, organisation_id) values ($1, $2, $3)",
      [ids.onetangi, ids.owner1, ids.org],
    );
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("cannot claim another owner's record", async () => {
    expect(
      await affected(owner1, "update public.owners set profile_id = $1 where id = $2", [ids.owner1User, ids.owner2]),
    ).toBe(0);
  });
});

describe("roles cannot be changed by their holder", () => {
  it("an owner cannot make themselves admin", async () => {
    const code = await errorCode(owner1, "update public.profiles set role = 'admin' where id = $1", [ids.owner1User]);
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("an owner can update their own name and phone", async () => {
    expect(
      await affected(owner1, "update public.profiles set full_name = 'Hana W', phone = '021 1' where id = $1", [
        ids.owner1User,
      ]),
    ).toBe(1);
  });

  it("an owner cannot change their email outside Supabase Auth", async () => {
    const code = await errorCode(owner1, "update public.profiles set email = 'x@example.test' where id = $1", [
      ids.owner1User,
    ]);
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("an admin cannot change their own role", async () => {
    const code = await errorCode(admin, "update public.profiles set role = 'owner' where id = $1", [ids.admin]);
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("an admin can change another login's role", async () => {
    expect(await affected(admin, "update public.profiles set role = 'admin' where id = $1", [ids.owner2User])).toBe(1);
  });
});

describe("admin-only tables", () => {
  for (const table of ["property_access", "channel_feeds", "leads"]) {
    it(`owners cannot read ${table}`, async () => {
      expect(await rows(owner1, `select * from public.${table}`)).toEqual([]);
      expect(await rows(owner2, `select * from public.${table}`)).toEqual([]);
    });
  }

  it("the admin sees everything in their organisation", async () => {
    const [counts] = await rows<Record<string, string>>(
      admin,
      `select (select count(*) from public.properties) as properties,
              (select count(*) from public.bookings) as bookings,
              (select count(*) from public.owners) as owners,
              (select count(*) from public.leads) as leads,
              (select count(*) from public.property_access) as access,
              (select count(*) from public.channel_feeds) as feeds`,
    );
    expect(counts).toEqual({ properties: "6", bookings: "40", owners: "3", leads: "3", access: "6", feeds: "12" });
  });

  it("a signed-in login with no profile sees nothing", async () => {
    for (const table of ["properties", "bookings", "owners", "profiles", "organisations"]) {
      expect(await rows(nobody, `select * from public.${table}`), table).toEqual([]);
    }
  });
});

describe("the public (not signed in)", () => {
  it("sees only properties shown on the website", async () => {
    const seen = await rows<{ id: string }>(anon, "select id from public.properties order by id");
    expect(seen.map((r) => r.id)).not.toContain(ids.nukuhau);
    expect(seen.map((r) => r.id)).not.toContain(ids.ponsonby);
    expect(seen.length).toBe(4);
  });

  it("cannot read a property's address or fees", async () => {
    for (const column of ["address_line", "management_fee_bps", "cleaning_fee_cents"]) {
      const code = await errorCode(anon, `select ${column} from public.properties`);
      expect(code, column).toBe(INSUFFICIENT_PRIVILEGE);
    }
  });

  it("sees booking links only for listed properties", async () => {
    const seen = await rows<{ property_id: string }>(anon, "select property_id from public.channel_listings");
    expect(seen.length).toBe(8);
    expect(seen.map((r) => r.property_id)).not.toContain(ids.nukuhau);
  });

  for (const table of [
    "bookings",
    "blocks",
    "owners",
    "owner_private_details",
    "profiles",
    "organisations",
    "property_owners",
    "property_access",
    "channel_feeds",
    "leads",
  ]) {
    it(`cannot read ${table}`, async () => {
      expect(await errorCode(anon, `select * from public.${table}`)).toBe(INSUFFICIENT_PRIVILEGE);
    });
  }

  it("can submit a new lead but not read it back", async () => {
    expect(
      await affected(
        anon,
        "insert into public.leads (organisation_id, name, email) values ($1, 'Test Person', 'test@example.test')",
        [ids.org],
      ),
    ).toBe(1);
    expect(
      await errorCode(
        anon,
        "insert into public.leads (organisation_id, name, email) values ($1, 'Test', 't@example.test') returning id",
        [ids.org],
      ),
    ).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("cannot submit a lead that is pre-marked as signed or has admin notes", async () => {
    expect(
      await errorCode(
        anon,
        "insert into public.leads (organisation_id, name, email, status) values ($1, 'T', 't@example.test', 'signed')",
        [ids.org],
      ),
    ).toBe(INSUFFICIENT_PRIVILEGE);
    expect(
      await errorCode(
        anon,
        "insert into public.leads (organisation_id, name, email, admin_notes) values ($1, 'T', 't@example.test', 'x')",
        [ids.org],
      ),
    ).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("cannot change or delete anything", async () => {
    expect(await errorCode(anon, "update public.properties set name = 'x'")).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(anon, "delete from public.channel_listings")).toBe(INSUFFICIENT_PRIVILEGE);
  });
});

describe("new logins", () => {
  it("get a profile when the server adds their role after creating the login (as Supabase Auth does)", async () => {
    const client = new pg.Client({ connectionString: DB_URL });
    await client.connect();
    try {
      await client.query("begin");
      const id = "00000000-0000-4000-8000-0000000000e2";
      await client.query(
        `insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data)
         values ('00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated',
                 'invited@example.test', '{"provider":"email"}'::jsonb)`,
        [id],
      );
      expect((await client.query("select 1 from public.profiles where id = $1", [id])).rowCount).toBe(0);
      await client.query(
        `update auth.users set raw_app_meta_data = raw_app_meta_data || $2::jsonb where id = $1`,
        [id, JSON.stringify({ role: "owner", owner_id: ids.owner3, full_name: "Kauri" })],
      );
      const profile = await client.query("select role, full_name from public.profiles where id = $1", [id]);
      expect(profile.rows).toEqual([{ role: "owner", full_name: "Kauri" }]);
      const owner = await client.query("select profile_id from public.owners where id = $1", [ids.owner3]);
      expect(owner.rows[0].profile_id).toBe(id);
    } finally {
      await client.query("rollback");
      await client.end();
    }
  });

  it("get no profile, and so no access, unless the server set their role", async () => {
    // Runs as the database owner, as Supabase Auth does when a login is created.
    const client = new pg.Client({ connectionString: DB_URL });
    await client.connect();
    try {
      await client.query("begin");
      const id = "00000000-0000-4000-8000-0000000000e1";
      await client.query(
        `insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
         values ('00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated',
                 'sneaky@example.test', '{}'::jsonb, '{"role":"admin"}'::jsonb)`,
        [id],
      );
      const found = await client.query("select 1 from public.profiles where id = $1", [id]);
      expect(found.rowCount).toBe(0);
    } finally {
      await client.query("rollback");
      await client.end();
    }
  });
});
