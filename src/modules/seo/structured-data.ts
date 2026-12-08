import { SITE, absoluteUrl } from "./site";

/**
 * schema.org JSON-LD for the home page. Deliberately limited to facts that are true today:
 * who the organisation is and what the website is. (No ratings, reviews, prices or app-store claims.)
 */
export function buildStructuredData() {
  const orgId = absoluteUrl("/#organization");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE.name,
        url: absoluteUrl("/"),
        logo: { "@type": "ImageObject", url: absoluteUrl("/icon-512.png"), width: 512, height: 512 },
        description: SITE.description,
      },
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        url: absoluteUrl("/"),
        name: SITE.name,
        description: SITE.description,
        inLanguage: SITE.language,
        publisher: { "@id": orgId },
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json"> tag. `<` is escaped so content can never close the script element. */
export const serializeJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
