/**
 * Best-effort country from the browser time zone, limited to the countries the API recognises.
 * Only a HINT: when the API sits behind a CDN that sends a geo header (Cloudflare / Vercel) that value wins server-side.
 * Returns undefined when unsure, so the server records "Unknown" rather than a wrong country.
 */
const EXACT: Record<string, string> = {
  "Africa/Lagos": "Nigeria",
  "Africa/Accra": "Ghana",
  "Africa/Nairobi": "Kenya",
  "Africa/Johannesburg": "South Africa",
  "Africa/Cairo": "Egypt",
  "Europe/London": "United Kingdom",
  "Europe/Berlin": "Germany",
  "Europe/Busingen": "Germany",
  "Europe/Paris": "France",
  "Europe/Dublin": "Ireland",
  "Europe/Amsterdam": "Netherlands",
  "Asia/Dubai": "United Arab Emirates",
  "Asia/Kolkata": "India",
  "Asia/Calcutta": "India",
  "America/Sao_Paulo": "Brazil",
  "America/Bahia": "Brazil",
  "America/Fortaleza": "Brazil",
  "America/Recife": "Brazil",
  "America/Manaus": "Brazil",
  "America/Toronto": "Canada",
  "America/Vancouver": "Canada",
  "America/Edmonton": "Canada",
  "America/Winnipeg": "Canada",
  "America/Halifax": "Canada",
  "America/Regina": "Canada",
  "America/St_Johns": "Canada",
  "America/New_York": "United States",
  "America/Chicago": "United States",
  "America/Denver": "United States",
  "America/Los_Angeles": "United States",
  "America/Phoenix": "United States",
  "America/Anchorage": "United States",
  "America/Detroit": "United States",
  "America/Boise": "United States",
  "America/Juneau": "United States",
  "Pacific/Honolulu": "United States",
};

export function countryHintFromTimeZone(timeZone: string | undefined): string | undefined {
  if (!timeZone) return undefined;
  if (EXACT[timeZone]) return EXACT[timeZone];
  if (timeZone.startsWith("America/Indiana/") || timeZone.startsWith("America/Kentucky/")) return "United States";
  return undefined;
}
