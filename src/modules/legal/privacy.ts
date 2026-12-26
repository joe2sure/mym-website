import type { LegalSection } from "./legal-page";

/** Describes what the app and website actually do. Update it whenever a new kind of data or provider is added. */
export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: "What we collect",
    bullets: [
      "Account details: name, email address, phone number if you give it, and your password (stored only as a scrambled hash). If you sign in with Google, Apple or Facebook, the identifier and basic details they share.",
      "Profile: age, gender, photos, video and voice introductions, bio, work, education, height, interests, languages and preferences, and optional details such as religion, ethnicity, drinking, smoking and children.",
      "Location: your device location, used to suggest people nearby and show distance. You can also send a map pin in a chat.",
      "Activity: likes and passes, matches, messages and media you send, stories, gifts, call records (who, when and how long), reports and blocks.",
      "Verification: selfies, documents or voice samples you submit to get a verified badge.",
      "Payments: what you bought, the amount and its status. Card details are handled by Paystack and are not stored by us.",
      "Device and technical data: push notification tokens, device type and error logs.",
      "Website: what you type into the waitlist or investor forms, and basic visit statistics.",
    ],
  },
  {
    heading: "How we use it",
    bullets: [
      "To create your account, suggest matches, and deliver messages, calls and notifications.",
      "To keep people safe: verifying profiles, reviewing reports and preventing abuse.",
      "To process purchases, answer support requests and fix problems.",
    ],
  },
  {
    heading: "Who can see it",
    paragraphs: [
      "Other members see your profile. Your matches see what you send them. Premium members can browse incognito from the app's settings.",
      "Messages are stored on our servers and are not end-to-end encrypted. Authorised staff may review content when it is reported or when safety or the law requires it.",
      "We do not sell your personal data.",
    ],
  },
  {
    heading: "Services that process data for us",
    bullets: [
      "Hosting and database providers, including Render",
      "Cloudinary (photos, video and voice files)",
      "LiveKit (audio and video calls)",
      "Google Firebase and Apple (push notifications)",
      "Email delivery providers",
      "Paystack (payments)",
      "KLIPY (GIF search: your search words and an account identifier)",
      "OpenStreetMap (map images)",
    ],
  },
  {
    heading: "Deleting your account and getting your data",
    paragraphs: [
      "In the app, open Settings to download a copy of your data or delete your account. If you cannot use the app, email us from the address on your account.",
      "Deletion hides your account straight away. You can undo it for 30 days, after which your profile, media and messages you sent are erased. Payment records are kept in anonymised form, and safety reports may be kept, where needed for legal or safety reasons.",
      "Depending on where you live, you may also have the right to correct your data, object to how it is used, or complain to your data protection authority.",
    ],
  },
  {
    heading: "Age and changes",
    paragraphs: [
      "Meet Your Match is only for people aged 18 or over.",
      "If this policy changes, we will post the new version here with a new date.",
    ],
  },
];
