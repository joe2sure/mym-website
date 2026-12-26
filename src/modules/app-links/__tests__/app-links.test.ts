import { describe, expect, it } from "vitest";
import { appleAppSiteAssociation, assetLinks, cleanReferralCode } from "../app-links";

describe("app links", () => {
  it("accepts only well-formed invite codes", () => {
    expect(cleanReferralCode(" ab12cd ")).toBe("AB12CD");
    expect(cleanReferralCode(["xy99", "zz"])).toBe("XY99");
    for (const bad of [undefined, "", "abc", "a".repeat(25), "<script>", "ab cd"]) expect(cleanReferralCode(bad)).toBeNull();
  });

  it("publishes nothing until the signing details are configured", () => {
    expect(assetLinks("com.meetsyourmatch.app", "")).toEqual([]);
    expect(appleAppSiteAssociation("", "com.meetsyourmatch.app").applinks.details).toEqual([]);
  });

  it("builds both verification files", () => {
    expect(assetLinks("a.b", "aa:bb, cc:dd")[0].target.sha256_cert_fingerprints).toEqual(["AA:BB", "CC:DD"]);
    expect(appleAppSiteAssociation("TEAM", "a.b").applinks.details[0].appID).toBe("TEAM.a.b");
  });
});
