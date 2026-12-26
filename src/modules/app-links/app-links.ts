/** Pure helpers for the links the mobile app relies on. The rules mirror the app's own (core/links/referral_link.dart). */

const CODE_SHAPE = /^[A-Za-z0-9]{4,24}$/;

export function cleanReferralCode(raw: string | string[] | undefined): string | null {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value && CODE_SHAPE.test(value) ? value.toUpperCase() : null;
}

/** Android's App Links file. An empty list until the signing fingerprint is configured. */
export function assetLinks(packageName: string, fingerprints: string) {
  const prints = fingerprints.split(",").map((f) => f.trim().toUpperCase()).filter(Boolean);
  if (!prints.length) return [];
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: packageName, sha256_cert_fingerprints: prints },
    },
  ];
}

/** Apple's Universal Links file. No entries until the team ID is configured. */
export function appleAppSiteAssociation(teamId: string, bundleId: string) {
  return {
    applinks: {
      apps: [] as string[],
      details: teamId ? [{ appID: `${teamId}.${bundleId}`, paths: ["/join", "/join/*"] }] : [],
    },
  };
}
