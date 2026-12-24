import { describe, expect, it } from "vitest";

import { splitPlaceQuery, toPlaceSuggestions, type PlaceCandidate } from "@/lib/places";

const place = (over: Partial<PlaceCandidate>): PlaceCandidate => ({
  latitude: 1,
  longitude: 2,
  timezone: "Europe/London",
  ...over,
});

const BIRMINGHAMS: PlaceCandidate[] = [
  place({ id: 1, name: "Birmingham", admin1: "England", country: "United Kingdom", country_code: "GB" }),
  place({ id: 2, name: "Birmingham", admin1: "Alabama", country: "United States", country_code: "US", timezone: "America/Chicago" }),
  place({ id: 3, name: "Birmingham", admin1: "Michigan", country: "United States", country_code: "US", timezone: "America/Detroit" }),
];

describe("birth place suggestions", () => {
  it("shows city, region and country so same-named places can be told apart", () => {
    expect(toPlaceSuggestions(BIRMINGHAMS, []).map((s) => s.label)).toEqual([
      "Birmingham, England, United Kingdom",
      "Birmingham, Alabama, United States",
      "Birmingham, Michigan, United States",
    ]);
  });

  it("narrows by a region or country typed after a comma", () => {
    const q = splitPlaceQuery("Birmingham, Alabama, USA");
    expect(q.name).toBe("Birmingham");
    expect(toPlaceSuggestions(BIRMINGHAMS, q.qualifiers).map((s) => s.id)).toEqual([2]);
    expect(toPlaceSuggestions(BIRMINGHAMS, ["uk"]).map((s) => s.id)).toEqual([1]);
    expect(toPlaceSuggestions(BIRMINGHAMS, ["al"]).map((s) => s.id)).toEqual([2]);
  });

  it("does not let Virginia match West Virginia", () => {
    const rows = [
      place({ id: 1, name: "Salem", admin1: "West Virginia", country: "United States", country_code: "US" }),
      place({ id: 2, name: "Salem", admin1: "Virginia", country: "United States", country_code: "US" }),
    ];
    expect(toPlaceSuggestions(rows, ["virginia"]).map((s) => s.id)).toEqual([2]);
  });

  it("never offers a place without coordinates or a valid time zone", () => {
    const rows = [
      place({ id: 1, name: "Nowhere", timezone: "Not/AZone" }),
      { id: 2, name: "Nowhere", timezone: "Europe/London" },
      place({ id: 3, name: "Somewhere", country: "India" }),
    ];
    expect(toPlaceSuggestions(rows, []).map((s) => s.id)).toEqual([3]);
  });

  it("offers only cities and towns, with name matches first", () => {
    const rows = [
      place({ id: 1, name: "Birmingham Municipal Airport", feature_code: "AIRP", admin1: "Alabama" }),
      place({ id: 2, name: "Princeton", feature_code: "PPL", admin1: "Alabama" }),
      place({ id: 3, name: "Birmingham", feature_code: "PPLA2", admin1: "Alabama" }),
    ];
    expect(toPlaceSuggestions(rows, [], "Birmingham").map((s) => s.id)).toEqual([3, 2]);
  });

  it("adds the county when two places would otherwise read the same", () => {
    const rows = [
      place({ id: 1, name: "Springfield", admin1: "Ohio", admin2: "Clark", country: "United States" }),
      place({ id: 2, name: "Springfield", admin1: "Ohio", admin2: "Summit", country: "United States" }),
    ];
    expect(toPlaceSuggestions(rows, []).map((s) => s.label)).toEqual([
      "Springfield, Clark, Ohio, United States",
      "Springfield, Summit, Ohio, United States",
    ]);
  });
});
