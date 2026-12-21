import { afterAll, describe, expect, it } from "vitest";
import { anon, as, asUser, closePool, ids, ownerRows } from "./db";

/**
 * Milestone 3 security: property photos, the property-photos bucket, owner invites and
 * the public's view of properties. Fixtures are added inside each test's transaction and
 * rolled back.
 */

const owner1 = asUser(ids.owner1User);
const owner2 = asUser(ids.owner2User);
const admin = asUser(ids.admin);
const INSUFFICIENT_PRIVILEGE = "42501";

afterAll(closePool);

const photo = (property: string, n: number, cover = false) =>
  `('${ids.org}', '${property}', 'properties/${property}/00000000-0000-4000-8000-00000000f${String(n).padStart(3, "0")}.webp', 'Photo ${n}', ${n}, ${cover})`;

const fixtures = `
  insert into public.property_photos (organisation_id, property_id, storage_path, alt_text, sort_order, is_cover) values
    ${photo(ids.acaciaBay, 1, true)},
    ${photo(ids.acaciaBay, 2)},
    ${photo(ids.ponsonby, 3, true)},
    ${photo(ids.onetangi, 4, true)},
    ${photo(ids.nukuhau, 5, true)};
`;

type Actor = typeof admin;

async function run(actor: Actor, sql: string, params: unknown[] = [], setup = fixtures) {
  return as(
    actor,
    async (c) => {
      try {
        const result = await c.query(sql, params);
        return { rows: result.rows as Record<string, unknown>[], count: result.rowCount ?? 0, error: null };
      } catch (error) {
        return { rows: [], count: 0, error: (error as { code?: string }).code ?? "unknown" };
      }
    },
    setup,
  );
}

const photoProperties = async (actor: Actor) =>
  new Set((await run(actor, "select property_id from public.property_photos")).rows.map((r) => r.property_id));

describe("property_photos", () => {
  it("the public sees photos of listed properties only", async () => {
    // Acacia Bay and Onetangi are on the website; Ponsonby and Nukuhau aren't.
    expect(await photoProperties(anon)).toEqual(new Set([ids.acaciaBay, ids.onetangi]));
  });

  it("an owner sees photos of their own properties only", async () => {
    expect(await photoProperties(owner1)).toEqual(new Set([ids.acaciaBay, ids.ponsonby]));
    expect(await photoProperties(owner2)).toEqual(new Set([ids.onetangi, ids.nukuhau]));
  });

  it("the admin sees every photo", async () => {
    expect(await photoProperties(admin)).toEqual(new Set([ids.acaciaBay, ids.ponsonby, ids.onetangi, ids.nukuhau]));
  });

  it("only the admin adds, changes or deletes photos", async () => {
    const insert = `insert into public.property_photos (organisation_id, property_id, storage_path, alt_text)
      values ('${ids.org}', '${ids.acaciaBay}', 'properties/${ids.acaciaBay}/00000000-0000-4000-8000-00000000f099.webp', 'New')`;
    expect((await run(anon, insert)).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(owner1, insert)).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(admin, insert)).error).toBeNull();

    for (const actor of [owner1, owner2]) {
      expect((await run(actor, "update public.property_photos set alt_text = 'changed'")).count).toBe(0);
      expect((await run(actor, "delete from public.property_photos")).count).toBe(0);
    }
    expect((await run(admin, "update public.property_photos set alt_text = 'changed'")).count).toBe(5);
  });

  it("a property has at most one cover photo", async () => {
    const second = `insert into public.property_photos (organisation_id, property_id, storage_path, alt_text, is_cover)
      values ('${ids.org}', '${ids.acaciaBay}', 'properties/${ids.acaciaBay}/00000000-0000-4000-8000-00000000f098.webp', 'Two', true)`;
    expect((await run(admin, second)).error).toBe("23505");
  });

  it("photo paths must be random file names inside the property's folder", async () => {
    const bad = `insert into public.property_photos (organisation_id, property_id, storage_path, alt_text)
      values ('${ids.org}', '${ids.acaciaBay}', 'properties/../secret.webp', 'Bad')`;
    expect((await run(admin, bad)).error).toBe("23514");
  });
});

describe("property-photos bucket", () => {
  const upload = (name: string) =>
    `insert into storage.objects (bucket_id, name, owner_id) values ('property-photos', 'properties/${ids.acaciaBay}/${name}.webp', null)`;

  it("is public to view, limited to 5 MB photos", async () => {
    expect(
      await ownerRows("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'property-photos'"),
    ).toEqual([{ public: true, file_size_limit: "5242880", allowed_mime_types: ["image/webp", "image/jpeg", "image/png"] }]);
  });

  it("only the admin uploads, replaces or deletes files", async () => {
    expect((await run(anon, upload("anon"), [], "")).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(owner1, upload("owner"), [], "")).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(admin, upload("admin"), [], "")).error).toBeNull();

    for (const actor of [anon, owner1]) {
      const result = await run(
        actor,
        "delete from storage.objects where bucket_id = 'property-photos'",
        [],
        upload("existing"),
      );
      expect(result.error === INSUFFICIENT_PRIVILEGE || result.count === 0).toBe(true);
    }
  });
});

describe("what the public and owners can't see", () => {
  it("the public can't read street addresses or fees", async () => {
    for (const column of ["address_line", "management_fee_bps", "cleaning_fee_cents", "cleaning_fee_gst_cents"]) {
      expect((await run(anon, `select ${column} from public.properties`, [], "")).error).toBe(INSUFFICIENT_PRIVILEGE);
    }
  });

  it("the public sees only listed, current properties", async () => {
    const setup = `update public.properties set archived_at = now() where id = '${ids.acaciaBay}'`;
    const seen = (await run(anon, "select id from public.properties", [], setup)).rows.map((r) => r.id);
    expect(seen).not.toContain(ids.acaciaBay);
    expect(seen).not.toContain(ids.nukuhau);
    expect(seen).toContain(ids.onetangi);
  });

  it("owners never read access codes, even for their own property", async () => {
    const setup = `update public.property_access set door_code_encrypted = 'v1:a:b:c'`;
    expect((await run(owner1, "select * from public.property_access", [], setup)).rows).toEqual([]);
  });

  it("owners can't change their own owner record or invite date", async () => {
    const result = await run(owner1, "update public.owners set invited_at = now(), gst_registered = true", [], "");
    expect(result.count).toBe(0);
  });

  it("owners can't write payout details through the Data API", async () => {
    const insert = `insert into public.owner_private_details (owner_id, organisation_id, bank_account_encrypted)
      values ('${ids.owner1}', '${ids.org}', 'v1:a:b:c')`;
    expect((await run(owner1, insert, [], "")).error).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
