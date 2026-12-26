import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { DISALLOWED_PATHS, NOINDEX_PATHS, SITE, absoluteUrl } from "../site";
import { buildStructuredData, serializeJsonLd } from "../structured-data";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const asset = (p: string) => join(ROOT, p);

/** Width/height from a PNG's IHDR chunk (no image library needed). */
function pngSize(path: string) {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

describe("search snippet", () => {
  it("has a title and description within the lengths search engines display", () => {
    expect(SITE.title.length).toBeGreaterThanOrEqual(30);
    expect(SITE.title.length).toBeLessThanOrEqual(60);
    expect(SITE.description.length).toBeGreaterThanOrEqual(70);
    expect(SITE.description.length).toBeLessThanOrEqual(160);
    expect(SITE.titleTemplate).toContain("%s");
  });
});

describe("icons and social images exist with the right dimensions", () => {
  it("ships the logo as favicon (svg + ico), apple icon, PWA icons and share images", () => {
    for (const f of ["src/app/icon.svg", "src/app/favicon.ico"]) expect(existsSync(asset(f)), f).toBe(true);
    expect(readFileSync(asset("src/app/icon.svg"), "utf8")).toContain("#ff5a46"); // the brand flame
    expect(pngSize(asset("src/app/apple-icon.png"))).toEqual({ width: 180, height: 180 });
    expect(pngSize(asset("public/icon-192.png"))).toEqual({ width: 192, height: 192 });
    expect(pngSize(asset("public/icon-512.png"))).toEqual({ width: 512, height: 512 });
    // 1200×630 is the size Facebook, LinkedIn, X and WhatsApp all render well
    expect(pngSize(asset("src/app/opengraph-image.png"))).toEqual({ width: 1200, height: 630 });
    expect(pngSize(asset("src/app/twitter-image.png"))).toEqual({ width: 1200, height: 630 });
    expect(existsSync(asset("src/app/opengraph-image.alt.txt"))).toBe(true);
  });

  it("the web manifest only references files that exist", () => {
    const m = manifest();
    expect(m.name).toBe(SITE.name);
    expect(m.theme_color).toBe(SITE.themeColor);
    for (const icon of m.icons ?? []) {
      const file = icon.src === "/icon.svg" ? "src/app/icon.svg" : `public${icon.src}`;
      expect(existsSync(asset(file)), icon.src).toBe(true);
    }
  });
});

describe("crawler files", () => {
  it("robots.txt allows the public site, blocks the private areas and points to an absolute sitemap", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.allow).toBe("/");
    expect(rule.disallow).toEqual([...DISALLOWED_PATHS]);
    expect(r.sitemap).toBe(absoluteUrl("/sitemap.xml"));
    expect(String(r.sitemap)).toMatch(/^https?:\/\//);
  });

  it("login and forgot-password are noindex but NOT disallowed, so crawlers can actually read the noindex", () => {
    for (const p of ["/login", "/forgot-password"]) {
      expect(NOINDEX_PATHS).toContain(p);
      expect(DISALLOWED_PATHS as readonly string[]).not.toContain(p);
    }
    for (const p of ["/admin", "/dashboard"]) expect(NOINDEX_PATHS).toContain(p);
  });

  it("the sitemap lists only the public home and legal pages, with absolute URLs", () => {
    const entries = sitemap();
    expect(entries.map((e) => e.url)).toEqual(["/", "/privacy", "/terms"].map((p) => absoluteUrl(p)));
    for (const p of NOINDEX_PATHS) expect(entries.some((e) => e.url.includes(p))).toBe(false);
  });
});

describe("structured data", () => {
  it("describes the organisation and website with absolute URLs and links them together", () => {
    const data = buildStructuredData();
    const [org, site] = data["@graph"] as Array<Record<string, unknown> & { publisher?: { "@id": string } }>;
    expect(data["@context"]).toBe("https://schema.org");
    expect(org["@type"]).toBe("Organization");
    expect(site["@type"]).toBe("WebSite");
    expect(String(org.url)).toMatch(/^https?:\/\//);
    expect((org.logo as { url: string }).url).toMatch(/^https?:\/\/.+\/icon-512\.png$/);
    expect(site.publisher?.["@id"]).toBe(org["@id"]);
  });

  it("makes no claims that could be false (no ratings, reviews, offers or prices)", () => {
    const text = JSON.stringify(buildStructuredData());
    for (const risky of ["aggregateRating", "review", "offers", "price", "SoftwareApplication"]) expect(text).not.toContain(risky);
  });

  it("escapes `<` so injected content can never close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("absoluteUrl", () => {
  it("joins paths onto the configured site origin without double slashes", () => {
    expect(absoluteUrl("/")).toMatch(/^https?:\/\/[^/]+\/$/);
    expect(absoluteUrl("/sitemap.xml")).not.toMatch(/[^:]\/\//);
  });
});
