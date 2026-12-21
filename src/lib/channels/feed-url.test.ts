import { describe, expect, it } from "vitest";

import { isFeedUrl, maskFeedUrl } from "./feed-url";
import { mockEvents } from "./mock";

describe("isFeedUrl", () => {
  it("accepts https calendar links on each booking site's domains", () => {
    expect(isFeedUrl("airbnb", "https://www.airbnb.co.nz/calendar/ical/123456.ics?s=abc")).toBe(true);
    expect(isFeedUrl("airbnb", "https://www.airbnb.com.au/calendar/ical/1.ics?s=x")).toBe(true);
    expect(isFeedUrl("bookabach", "https://www.bookabach.co.nz/icalendar/abc.ics")).toBe(true);
    expect(isFeedUrl("bookabach", "https://www.vrbo.com/icalendar/abc.ics")).toBe(true);
  });

  it("refuses other sites, plain http, logins, odd ports and look-alike domains", () => {
    expect(isFeedUrl("airbnb", "http://www.airbnb.co.nz/calendar/ical/1.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://www.vrbo.com/icalendar/abc.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://airbnb.co.nz.evil.example/x.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://notairbnb.co.nz/x.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://user:pw@www.airbnb.co.nz/x.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://www.airbnb.co.nz:8443/x.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "https://127.0.0.1/x.ics")).toBe(false);
    expect(isFeedUrl("airbnb", "not a link")).toBe(false);
  });
});

describe("maskFeedUrl", () => {
  it("hides the secret part of a saved link", () => {
    const masked = maskFeedUrl("https://www.airbnb.co.nz/calendar/ical/123456.ics?s=secret-token");
    expect(masked).toBe("airbnb.co.nz/…/123456.ics");
    expect(masked).not.toContain("secret");
  });
});

describe("mockEvents", () => {
  it("is predictable, so repeated syncs update rather than duplicate", () => {
    const a = mockEvents("00000000-0000-4000-8000-000000000201", "2027-01-10");
    const b = mockEvents("00000000-0000-4000-8000-000000000201", "2027-01-25");
    expect(a).toEqual(b);
    expect(a.filter((e) => e.kind === "stay")).toHaveLength(3);
    expect(a.filter((e) => e.kind === "unavailable")).toHaveLength(1);
  });

  it("gives each listing its own non-overlapping stays", () => {
    const events = mockEvents("00000000-0000-4000-8000-000000000305", "2027-01-10");
    const stays = events.filter((e) => e.kind === "stay");
    for (let i = 1; i < stays.length; i++) expect(stays[i].checkIn >= stays[i - 1].checkOut).toBe(true);
    expect(events.every((e) => e.checkOut > e.checkIn)).toBe(true);
  });
});
