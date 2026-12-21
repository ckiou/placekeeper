import { afterAll, describe, expect, it } from "vitest";

import { affected, anon, asUser, closePool, errorCode, ids, ownerRows, rows } from "./db";

/**
 * Milestone 4 security: booking money is admin-only, feeds are admin-only, and the
 * scheduled import's function can't be called through the Data API.
 */

const owner1 = asUser(ids.owner1User);
const owner2 = asUser(ids.owner2User);
const admin = asUser(ids.admin);
const INSUFFICIENT_PRIVILEGE = "42501";
const UNIQUE_VIOLATION = "23505";

afterAll(closePool);

describe("booking_private_details (amounts and admin notes)", () => {
  it("the admin sees every booking's amounts", async () => {
    const [{ count }] = await rows<{ count: string }>(admin, "select count(*) from public.booking_private_details");
    expect(Number(count)).toBeGreaterThan(0);
  });

  it("owners can't read any amounts, even for their own properties", async () => {
    expect(await rows(owner1, "select * from public.booking_private_details")).toEqual([]);
    expect(await rows(owner2, "select * from public.booking_private_details")).toEqual([]);
  });

  it("owners can't add or change amounts", async () => {
    const [booking] = await ownerRows<{ id: string }>(
      "select id from public.bookings where property_id = $1 limit 1",
      [ids.acaciaBay],
    );
    expect(
      await errorCode(
        owner1,
        `insert into public.booking_private_details (booking_id, organisation_id, gross_cents) values ($1, $2, 1)`,
        [booking.id, ids.org],
      ),
    ).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await affected(owner1, "update public.booking_private_details set gross_cents = 1")).toBe(0);
    expect(await affected(owner1, "delete from public.booking_private_details")).toBe(0);
  });

  it("the public has no access at all", async () => {
    expect(await errorCode(anon, "select * from public.booking_private_details")).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("bookings themselves no longer hold any money columns", async () => {
    const columns = await ownerRows<{ column_name: string }>(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'bookings'",
    );
    const names = columns.map((c) => c.column_name);
    expect(names).toContain("check_in");
    expect(names.filter((n) => n.includes("cents") || n === "amounts_entered_at")).toEqual([]);
  });

  it("an owner reads their bookings' dates, not other owners'", async () => {
    const mine = await rows<{ property_id: string }>(owner2, "select property_id from public.bookings");
    expect(mine.length).toBeGreaterThan(0);
    // Owner 2 owns Nukuhau and Onetangi, and co-owns property 105 with owner 3.
    expect(new Set(mine.map((r) => r.property_id))).toEqual(
      new Set([ids.onetangi, ids.nukuhau, "00000000-0000-4000-8000-000000000105"]),
    );
  });
});

describe("channel_feeds (secret calendar links)", () => {
  it("owners and the public can't read feeds", async () => {
    expect(await rows(owner1, "select * from public.channel_feeds")).toEqual([]);
    expect(await errorCode(anon, "select * from public.channel_feeds")).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("owners can't change a feed, even for their own property", async () => {
    expect(
      await affected(owner1, `update public.channel_feeds set ical_url = 'https://www.airbnb.co.nz/calendar/ical/1.ics'`),
    ).toBe(0);
  });

  it("feed links must be https", async () => {
    expect(
      await errorCode(admin, `update public.channel_feeds set ical_url = 'http://www.airbnb.co.nz/x.ics'`),
    ).toBe("23514");
  });
});

describe("the scheduled import", () => {
  it("signed-in users and the public can't call the job's function", async () => {
    expect(await errorCode(admin, "select private.request_ical_sync()")).toBe(INSUFFICIENT_PRIVILEGE);
    expect(await errorCode(anon, "select private.request_ical_sync()")).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it("is scheduled hourly", async () => {
    const jobs = await ownerRows<{ schedule: string }>("select schedule from cron.job where jobname = 'ical-sync'");
    expect(jobs).toEqual([{ schedule: "17 * * * *" }]);
  });

  it("imported blocks can't be duplicated", async () => {
    const insert = `insert into public.blocks (organisation_id, property_id, starts_on, ends_on, reason, source, external_uid)
      values ($1, $2, '2027-05-01', '2027-05-03', 'channel_unavailable', 'airbnb', 'dup@airbnb.test')`;
    expect(await errorCode(admin, insert, [ids.org, ids.acaciaBay])).toBeNull();
    const twice = `with a as (${insert} returning id) ${insert}`;
    expect(await errorCode(admin, twice, [ids.org, ids.acaciaBay])).toBe(UNIQUE_VIOLATION);
  });
});
