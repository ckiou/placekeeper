import { afterAll, describe, expect, it } from "vitest";
import { anon, as, asUser, closePool, ids, ownerRows } from "./db";

/**
 * Website CMS security: the public and owners see published content only, never drafts,
 * and only admins change content or upload photos. Fixtures are added inside each test's
 * transaction and rolled back.
 */

const owner1 = asUser(ids.owner1User);
const admin = asUser(ids.admin);
const INSUFFICIENT_PRIVILEGE = "42501";
/** Only this file's fixture guides, so other local data can't affect the results. */
const FIXTURE_POSTS = "slug in ('live-guide', 'draft-guide', 'scheduled-guide')";

afterAll(closePool);

const fixtures = `
  delete from public.page_sections;
  delete from public.site_settings;
  insert into public.page_sections (organisation_id, page, section_key, draft, published, published_at) values
    ('${ids.org}', 'home', 'hero', '{"headline": "secret draft"}', '{"headline": "live text"}', now()),
    ('${ids.org}', 'home', 'cta', '{"title": "never published"}', null, null);
  insert into public.posts (organisation_id, slug, title, body_markdown, status, published_at) values
    ('${ids.org}', 'live-guide', 'Live guide', 'Hello', 'published', now() - interval '1 day'),
    ('${ids.org}', 'draft-guide', 'Draft guide', 'Secret', 'draft', null),
    ('${ids.org}', 'scheduled-guide', 'Scheduled guide', 'Soon', 'published', now() + interval '7 days');
  insert into public.site_settings (organisation_id, contact_email) values ('${ids.org}', 'real@example.test');
`;

type Actor = typeof admin;

/** Runs SQL as the actor with the fixtures present. Returns rows, or the error code. */
async function run(actor: Actor, sql: string, params: unknown[] = []) {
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
    fixtures,
  );
}

describe("the public (not signed in)", () => {
  it("reads published page text through the view, never drafts", async () => {
    const { rows } = await run(anon, "select section_key, published from public.published_page_sections");
    expect(rows).toEqual([{ section_key: "hero", published: { headline: "live text" } }]);
  });

  it("cannot read the draft column at all", async () => {
    expect((await run(anon, "select draft from public.page_sections")).error).toBe(INSUFFICIENT_PRIVILEGE);
    const { rows } = await run(anon, "select section_key from public.page_sections");
    expect(rows.map((r) => r.section_key)).toEqual(["hero"]);
  });

  it("sees only guides that are published and due", async () => {
    const { rows } = await run(anon, `select slug from public.posts where ${FIXTURE_POSTS} order by slug`);
    expect(rows.map((r) => r.slug)).toEqual(["live-guide"]);
  });

  it("reads the contact details", async () => {
    const { rows } = await run(anon, "select contact_email from public.site_settings");
    expect(rows).toEqual([{ contact_email: "real@example.test" }]);
  });

  it("cannot change any CMS table", async () => {
    for (const sql of [
      `insert into public.posts (organisation_id, slug, title, status) values ('${ids.org}', 'spam', 'Spam', 'draft')`,
      "update public.posts set title = 'Hacked'",
      "delete from public.posts",
      "update public.page_sections set published = '{}'",
      "delete from public.page_sections",
      "update public.site_settings set contact_email = 'evil@example.test'",
    ]) {
      expect((await run(anon, sql)).error, sql).toBe(INSUFFICIENT_PRIVILEGE);
    }
  });
});

describe("owners (signed in, not admin)", () => {
  it("cannot read draft page text, by table or view", async () => {
    expect((await run(owner1, "select draft from public.page_sections")).rows).toEqual([]);
    expect((await run(owner1, "select * from public.published_page_sections")).rows).toEqual([]);
  });

  it("see only published guides", async () => {
    const { rows } = await run(owner1, `select slug from public.posts where ${FIXTURE_POSTS} order by slug`);
    expect(rows.map((r) => r.slug)).toEqual(["live-guide"]);
  });

  it("cannot add, change or delete content", async () => {
    const insert = await run(
      owner1,
      `insert into public.posts (organisation_id, slug, title, status) values ('${ids.org}', 'spam', 'Spam', 'draft')`,
    );
    expect(insert.error).toBe(INSUFFICIENT_PRIVILEGE);
    const insertSection = await run(
      owner1,
      `insert into public.page_sections (organisation_id, page, section_key, draft) values ('${ids.org}', 'about', 'intro', '{}')`,
    );
    expect(insertSection.error).toBe(INSUFFICIENT_PRIVILEGE);
    for (const sql of [
      "update public.posts set title = 'Hacked'",
      "delete from public.posts",
      "update public.page_sections set published = draft",
      "delete from public.page_sections",
      "update public.site_settings set contact_email = 'evil@example.test'",
      "delete from public.site_settings",
    ]) {
      const result = await run(owner1, sql);
      expect(result.error === INSUFFICIENT_PRIVILEGE || result.count === 0, sql).toBe(true);
    }
  });
});

describe("admin", () => {
  it("sees drafts and every guide", async () => {
    expect((await run(admin, "select count(*)::int as n from public.page_sections")).rows).toEqual([{ n: 2 }]);
    expect((await run(admin, `select count(*)::int as n from public.posts where ${FIXTURE_POSTS}`)).rows).toEqual([
      { n: 3 },
    ]);
  });

  it("can publish page text and write guides", async () => {
    expect((await run(admin, "update public.page_sections set published = draft, published_at = now()")).count).toBe(2);
    const insert = await run(
      admin,
      `insert into public.posts (organisation_id, slug, title, status) values ('${ids.org}', 'new-guide', 'New', 'draft')`,
    );
    expect(insert.error).toBeNull();
  });

  it("can save the privacy policy and terms pages, but no unknown page", async () => {
    const upsert = (page: string) =>
      run(
        admin,
        `insert into public.page_sections (organisation_id, page, section_key, draft)
         values ('${ids.org}', '${page}', 'body', '{"lastUpdated":"21/12/2026","body":"Text"}')`,
      );
    expect((await upsert("privacy")).error).toBeNull();
    expect((await upsert("terms")).error).toBeNull();
    expect((await upsert("secret")).error).toBe("23514");
  });

  it("cannot publish a guide without a date, or a cover without a description", async () => {
    expect((await run(admin, "update public.posts set published_at = null where slug = 'live-guide'")).error).toBe("23514");
    expect(
      (await run(admin, "update public.posts set cover_image_path = 'posts/a.webp' where slug = 'live-guide'")).error,
    ).toBe("23514");
  });
});

describe("site-media photo bucket", () => {
  const upload = (name: string) =>
    `insert into storage.objects (bucket_id, name, owner_id) values ('site-media', 'posts/${name}.webp', null)`;

  it("is public to view, limited to 5 MB photos", async () => {
    const rows = await ownerRows(
      "select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'site-media'",
    );
    expect(rows).toEqual([
      { public: true, file_size_limit: "5242880", allowed_mime_types: ["image/webp", "image/jpeg", "image/png"] },
    ]);
  });

  it("only admins can upload, replace or delete photos", async () => {
    expect((await run(anon, upload("anon"))).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(owner1, upload("owner"))).error).toBe(INSUFFICIENT_PRIVILEGE);
    expect((await run(admin, upload("admin"))).error).toBeNull();

    const setup = `${fixtures}; ${upload("existing")};`;
    for (const actor of [anon, owner1]) {
      const changed = await as(
        actor,
        async (c) => {
          try {
            const updated = await c.query("update storage.objects set name = 'posts/moved.webp' where bucket_id = 'site-media'");
            const deleted = await c.query("delete from storage.objects where bucket_id = 'site-media'");
            return (updated.rowCount ?? 0) + (deleted.rowCount ?? 0);
          } catch {
            return 0;
          }
        },
        setup,
      );
      expect(changed).toBe(0);
    }
  });
});
