import { buildStructuredData, serializeJsonLd } from "../structured-data";

/** Server component: emits the home page's structured data. */
export function JsonLd() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildStructuredData()) }} />;
}
