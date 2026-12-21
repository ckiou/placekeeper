import { afterAll, describe, expect, it } from "vitest";

import { anon, as, asUser, closePool, ids, ownerRows } from "./db";

/**
 * Milestone 5 security: an owner reads only their own issued statements, their lines and
 * their PDFs; drafts are admin-only; issued statements never change except to be voided.
 */

const owner1 = asUser(ids.owner1User);
const owner2 = asUser(ids.owner2User);
const admin = asUser(ids.admin);
const INSUFFICIENT_PRIVILEGE = "42501";
const RAISED = "P0001";

const s = {
  owner1Issued: "00000000-0000-4000-8000-00000000f001",
  owner1Draft: "00000000-0000-4000-8000-00000000f002",
  owner2Issued: "00000000-0000-4000-8000-00000000f003",
};

const statement = (id: string, owner: string, month: string, status: "draft" | "issued", n: number) => {
  const issued = status === "issued";
  const number = `PK-${month.slice(0, 4)}-${month.slice(5, 7)}-000${n}`;
  return `insert into public.statements (id, organisation_id, owner_id, period_month, status, number, owner_name,
      owner_gst_registered, business_gst_registered, gst_rate_bps, flat_rate_credit_bps, net_payout_cents,
      pdf_path, issued_at)
    values ('${id}', '${ids.org}', '${owner}', '${month}-01', '${status}', ${issued ? `'${number}'` : "null"}, 'Owner',
      false, false, 1500, 850, 100000,
      ${issued ? `'${owner}/${month}-${number}.pdf'` : "null"}, ${issued ? "now()" : "null"});`;
};

const line = (statementId: string, property: string) =>
  `insert into public.statement_lines (statement_id, organisation_id, property_id, property_name, line_type, description, amount_cents)
    values ('${statementId}', '${ids.org}', '${property}', 'Sample', 'booking_income', 'Accommodation', 100000);`;

const file = (owner: string, month: string, n: number) =>
  `insert into storage.objects (bucket_id, name) values ('statements', '${owner}/${month}-PK-${month.slice(0, 4)}-${month.slice(5, 7)}-000${n}.pdf');`;

// Lines go in while their statement is a draft; then it is issued, as the app does.
const fixtures = [
  statement(s.owner1Issued, ids.owner1, "2026-11", "draft", 1),
  line(s.owner1Issued, ids.acaciaBay),
  `update public.statements set status = 'issued', number = 'PK-2026-11-0001',
     pdf_path = '${ids.owner1}/2026-11-PK-2026-11-0001.pdf', issued_at = now() where id = '${s.owner1Issued}';`,
  statement(s.owner1Draft, ids.owner1, "2026-12", "draft", 2),
  line(s.owner1Draft, ids.acaciaBay),
  statement(s.owner2Issued, ids.owner2, "2026-11", "draft", 3),
  line(s.owner2Issued, ids.nukuhau),
  `update public.statements set status = 'issued', number = 'PK-2026-11-0003',
     pdf_path = '${ids.owner2}/2026-11-PK-2026-11-0003.pdf', issued_at = now() where id = '${s.owner2Issued}';`,
  file(ids.owner1, "2026-11", 1),
  file(ids.owner2, "2026-11", 3),
].join("\n");

const query = <T>(actor: Parameters<typeof as>[0], sql: string) =>
  as(actor, async (c) => (await c.query(sql)).rows as T[], fixtures);

const failsWith = (actor: Parameters<typeof as>[0], sql: string) =>
  as(
    actor,
    async (c) => {
      try {
        await c.query(sql);
        return null;
      } catch (error) {
        return (error as { code?: string }).code ?? "unknown";
      }
    },
    fixtures,
  );

const count = (actor: Parameters<typeof as>[0], sql: string) =>
  as(actor, async (c) => (await c.query(sql)).rowCount ?? 0, fixtures);

afterAll(closePool);

describe("statements", () => {
  it("the admin sees every statement, drafts included", async () => {
    const all = await query<{ id: string }>(admin, "select id from public.statements order by id");
    expect(all.map((r) => r.id)).toEqual([s.owner1Issued, s.owner1Draft, s.owner2Issued]);
  });

  it("an owner sees only their own issued statements, never drafts or another owner's", async () => {
    expect(await query(owner1, "select id from public.statements")).toEqual([{ id: s.owner1Issued }]);
    expect(await query(owner2, "select id from public.statements")).toEqual([{ id: s.owner2Issued }]);
  });

  it("an owner reads only the lines of their own issued statements", async () => {
    const lines = await query<{ statement_id: string }>(owner1, "select statement_id from public.statement_lines");
    expect(lines).toEqual([{ statement_id: s.owner1Issued }]);
  });

  it("owners can't add, change or delete statements or lines", async () => {
    expect(
      await failsWith(owner1, `insert into public.statement_lines (statement_id, organisation_id, property_id, property_name,
        line_type, description, amount_cents) values ('${s.owner1Draft}', '${ids.org}', '${ids.acaciaBay}', 'x',
        'adjustment', 'x', 1)`),
    ).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await count(owner1, "update public.statements set net_payout_cents = 1")).toBe(0);
    expect(await count(owner1, "delete from public.statement_lines")).toBe(0);
  });

  it("the public has no access", async () => {
    expect(await failsWith(anon, "select * from public.statements")).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await failsWith(anon, "select * from public.statement_lines")).toBe(INSUFFICIENT_PRIVILEGE);
  });
});

describe("issued statements can't change", () => {
  it("refuses changes to an issued statement's amounts, even by the admin", async () => {
    expect(await failsWith(admin, `update public.statements set net_payout_cents = 1 where id = '${s.owner1Issued}'`)).toBe(RAISED);
  });

  it("refuses changes to an issued statement's lines", async () => {
    expect(await failsWith(admin, `update public.statement_lines set amount_cents = 1 where statement_id = '${s.owner1Issued}'`)).toBe(RAISED);
    expect(await failsWith(admin, `delete from public.statement_lines where statement_id = '${s.owner1Issued}'`)).toBe(RAISED);
  });

  it("refuses deleting an issued statement", async () => {
    expect(await failsWith(admin, `delete from public.statements where id = '${s.owner1Issued}'`)).toBe(RAISED);
  });

  it("allows voiding with a reason, then nothing more", async () => {
    const result = await as(
      admin,
      async (c) => {
        await c.query(
          `update public.statements set status = 'void', voided_at = now(), void_reason = 'Wrong cleaning fee' where id = $1`,
          [s.owner1Issued],
        );
        try {
          await c.query(`update public.statements set void_reason = 'Changed' where id = $1`, [s.owner1Issued]);
          return "changed";
        } catch (error) {
          return (error as { code?: string }).code;
        }
      },
      fixtures,
    );
    expect(result).toBe(RAISED);
  });

  it("deleting a booking later only unlinks it from an issued statement's line", async () => {
    const result = await as(
      admin,
      async (c) => {
        const booking = (await c.query(`select id from public.bookings where property_id = $1 limit 1`, [ids.acaciaBay])).rows[0].id;
        await c.query(`update public.statements set status = 'draft', number = null, pdf_path = null, issued_at = null where id = $1`, [
          s.owner1Draft,
        ]);
        await c.query(`update public.statement_lines set booking_id = $1 where statement_id = $2`, [booking, s.owner1Draft]);
        await c.query(
          `update public.statements set status = 'issued', number = 'PK-2026-12-0002',
             pdf_path = '${ids.owner1}/2026-12-PK-2026-12-0002.pdf', issued_at = now() where id = $1`,
          [s.owner1Draft],
        );
        await c.query(`delete from public.bookings where id = $1`, [booking]);
        return (await c.query(`select booking_id, amount_cents from public.statement_lines where statement_id = $1`, [s.owner1Draft])).rows;
      },
      fixtures,
    );
    expect(result).toEqual([{ booking_id: null, amount_cents: "100000" }]);
  });

  it("draft lines can still change", async () => {
    expect(await count(admin, `update public.statement_lines set amount_cents = 5 where statement_id = '${s.owner1Draft}'`)).toBe(1);
  });
});

describe("statement PDFs", () => {
  it("the bucket is private and takes PDFs only", async () => {
    const [bucket] = await ownerRows<{ public: boolean; allowed_mime_types: string[] }>(
      "select public, allowed_mime_types from storage.buckets where id = 'statements'",
    );
    expect(bucket).toEqual({ public: false, allowed_mime_types: ["application/pdf"] });
  });

  it("an owner reads only their own folder", async () => {
    const mine = await query<{ name: string }>(owner1, "select name from storage.objects where bucket_id = 'statements'");
    expect(mine.map((r) => r.name)).toEqual([`${ids.owner1}/2026-11-PK-2026-11-0001.pdf`]);
  });

  it("owners can't upload statement files", async () => {
    expect(
      await failsWith(owner1, `insert into storage.objects (bucket_id, name) values ('statements', '${ids.owner1}/fake.pdf')`),
    ).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("the public reads none", async () => {
    expect(await query(anon, "select name from storage.objects where bucket_id = 'statements'")).toEqual([]);
  });
});
