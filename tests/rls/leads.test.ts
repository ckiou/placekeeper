import { afterAll, describe, expect, it } from "vitest";

import { affected, anon, asUser, closePool, errorCode, ids, ownerRows, rows } from "./db";

/**
 * Leads (website appraisal requests). Since Milestone 2 nobody inserts through the Data
 * API except an admin: the website's server action validates each request (honeypot,
 * rate limit) and saves it with the secret key.
 */

const owner1 = asUser(ids.owner1User);
const owner2 = asUser(ids.owner2User);
const admin = asUser(ids.admin);
const INSUFFICIENT_PRIVILEGE = "42501";

const insertLead =
  "insert into public.leads (organisation_id, name, email) values ($1, 'Test Person', 'test@example.test')";

afterAll(closePool);

describe("leads", () => {
  it("the public cannot insert, read, change or delete leads", async () => {
    expect(await errorCode(anon, insertLead, [ids.org])).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(anon, "select * from public.leads")).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(anon, "update public.leads set status = 'lost'")).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(anon, "delete from public.leads")).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("owners cannot insert leads", async () => {
    expect(await errorCode(owner1, insertLead, [ids.org])).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(owner2, insertLead, [ids.org])).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("owners cannot read, change or delete leads, including the IP hash", async () => {
    expect(await rows(owner1, "select id, submitter_hash from public.leads")).toEqual([]);
    expect(await affected(owner1, "update public.leads set status = 'lost'")).toBe(0);
    expect(await affected(owner2, "delete from public.leads")).toBe(0);
  });

  it("the admin reads leads and updates their status and notes", async () => {
    const seen = await rows<{ id: string }>(admin, "select id, submitter_hash, notified_at from public.leads");
    expect(seen.length).toBe(3);
    expect(
      await affected(admin, "update public.leads set status = 'contacted', admin_notes = 'Called on 21/12' where id = $1", [
        seen[0].id,
      ]),
    ).toBe(1);
  });

  it("the admin can add a lead by hand", async () => {
    expect(await affected(admin, insertLead, [ids.org])).toBe(1);
  });

  it("rejects an IP hash that isn't a SHA-256 hex digest", async () => {
    // Guards against the raw IP address ever being stored by mistake.
    const code = await errorCode(
      admin,
      "insert into public.leads (organisation_id, name, email, submitter_hash) values ($1, 'T', 't@example.test', '203.0.113.7')",
      [ids.org],
    );
    expect(code).toBe("23514");
  });

  it("schedules the nightly job that clears old IP hashes", async () => {
    // cron.job is only readable by the database owner, so this reads it without a role.
    const jobs = await ownerRows<{ jobname: string; schedule: string }>(
      "select jobname, schedule from cron.job where jobname = 'clear-lead-submitter-hashes'",
    );
    expect(jobs).toEqual([{ jobname: "clear-lead-submitter-hashes", schedule: "15 14 * * *" }]);
  });
});
