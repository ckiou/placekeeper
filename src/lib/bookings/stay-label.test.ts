import { describe, expect, it } from "vitest";

import { stayBarLabel } from "./stay-label";

describe("stayBarLabel", () => {
  it("shows the guest and booking site when the bar is wide", () => {
    expect(stayBarLabel("Grace", "airbnb", 4)).toBe("Grace · Airbnb");
  });
  it("shows the name alone on a short bar", () => {
    expect(stayBarLabel("Tama", "bookabach", 3)).toBe("Tama");
    expect(stayBarLabel("Tama", "bookabach", 2)).toBe("Tama");
  });
  it("shows an initial when one day is visible", () => {
    expect(stayBarLabel("ānaru", "manual", 1)).toBe("Ā");
  });
  it("falls back to Guest when the calendar gave no name", () => {
    expect(stayBarLabel(null, "airbnb", 5)).toBe("Guest · Airbnb");
    expect(stayBarLabel("", "airbnb", 1)).toBe("G");
  });
});
