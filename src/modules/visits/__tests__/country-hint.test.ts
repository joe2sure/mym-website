import { describe, expect, it } from "vitest";
import { countryHintFromTimeZone } from "../country-hint";

describe("countryHintFromTimeZone", () => {
  it.each([
    ["Africa/Lagos", "Nigeria"],
    ["Africa/Accra", "Ghana"],
    ["Europe/London", "United Kingdom"],
    ["America/New_York", "United States"],
    ["America/Indiana/Indianapolis", "United States"],
    ["America/Toronto", "Canada"],
    ["America/Sao_Paulo", "Brazil"],
    ["Asia/Kolkata", "India"],
    ["Asia/Dubai", "United Arab Emirates"],
  ])("%s → %s", (tz, country) => {
    expect(countryHintFromTimeZone(tz)).toBe(country);
  });

  it("does not guess when unsure (the server then records Unknown instead of a wrong country)", () => {
    expect(countryHintFromTimeZone("America/Mexico_City")).toBeUndefined(); // not a "United States" just because of America/*
    expect(countryHintFromTimeZone("Africa/Dakar")).toBeUndefined(); // not "Nigeria" just because of Africa/*
    expect(countryHintFromTimeZone("UTC")).toBeUndefined();
    expect(countryHintFromTimeZone(undefined)).toBeUndefined();
  });
});
