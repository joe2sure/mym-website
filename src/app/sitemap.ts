import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/modules/seo";

/** Only public, indexable pages belong here (the console, member area and auth pages are excluded on purpose). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.3 },
  ];
}



// import type { MetadataRoute } from "next";
// import { absoluteUrl } from "@/modules/seo";

// /** Only public, indexable pages belong here (the console, member area and auth pages are excluded on purpose). */
// export default function sitemap(): MetadataRoute.Sitemap {
//   return [{ url: absoluteUrl("/"), lastModified: new Date(), changeFrequency: "weekly", priority: 1 }];
// }
