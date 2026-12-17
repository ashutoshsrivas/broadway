import { SETTING_KEYS } from "@/lib/settings";
import type { CopyField } from "@/lib/page-copy";

/**
 * Editable wording that lives in the settings table rather than the page-copy
 * registry — the footer's details, the notice strip, the bands that have a
 * screen of their own in the admin panel.
 *
 * This exists so "Edit Website" can reach them without putting them on the
 * Pages form as well. The Pages form is a list of page wording; the shop's
 * address belongs on Footer & Contact, where it already is. What the inline
 * editor needs is only what to *call* each field and what it falls back to,
 * and that is all this file is: labels for keys that already exist.
 *
 * Every default below is the exact fallback the component uses when the field
 * is unset, so an empty box always shows the wording actually on the page.
 * If one of those fallbacks changes, change it here too — they are two halves
 * of the same promise.
 */
export const EXTRA_EDIT_FIELDS: CopyField[] = [
  // ── The footer ──
  {
    key: SETTING_KEYS.footerAbout,
    label: "About Us",
    hint: "A blank line starts a new paragraph.",
    type: "text",
    default:
      "Founded in 1960, Broadway Opticians is a niche eyewear boutique in the foothills of the Himalayas at Mussoorie.\n\nOur mission is an unparalleled eyewear experience, through a curated selection of the finest international designer houses — chosen to suit your own style rather than the season's.",
  },
  {
    key: SETTING_KEYS.footerAddress,
    label: "Address",
    type: "text",
    default: "Address to be confirmed — set it in the admin panel",
  },
  { key: SETTING_KEYS.footerPhone, label: "Phone", type: "line", default: "Phone to be confirmed" },
  {
    key: SETTING_KEYS.footerPhoneAlt,
    label: "Second phone (optional)",
    type: "line",
    default: "",
  },
  { key: SETTING_KEYS.footerEmail, label: "Email", type: "line", default: "care@example.com" },
  {
    key: SETTING_KEYS.footerHours,
    label: "Opening hours",
    type: "text",
    default: "Open 7 days a week · 10am – 8pm",
  },
  {
    key: SETTING_KEYS.footerMapsUrl,
    label: "Google Maps link",
    hint: "The address of the shop's pin on Google Maps.",
    type: "line",
    default: "",
  },
  {
    key: SETTING_KEYS.footerInstagram,
    label: "Instagram address",
    type: "line",
    default: "https://instagram.com",
  },
  {
    key: SETTING_KEYS.footerFacebook,
    label: "Facebook address",
    type: "line",
    default: "https://facebook.com",
  },

  // ── The notice strip above the header ──
  {
    key: SETTING_KEYS.announcementNotices,
    label: "The notices that scroll along the strip",
    hint: "One per line. The whole strip can be switched off under Homepage Settings.",
    type: "text",
    default:
      "Complimentary shipping on orders above ₹2,000\nFree lens fitting & frame adjustment at all stores\n100% authentic — every frame ships with its brand warranty",
  },

  // ── Headings the shop writes, on bands that are otherwise made of stock ──
  {
    key: SETTING_KEYS.mustHaveHeading,
    label: "Heading over the single featured frame",
    type: "line",
    default: "Eyewear You Must Have!",
  },
  {
    key: SETTING_KEYS.logoRowHeading,
    label: "Heading over the row of brand marks",
    type: "line",
    default: "The Houses We Carry",
  },
  {
    key: SETTING_KEYS.designerEditEyebrow,
    label: "Designer edit — small line above the heading",
    type: "line",
    default: "Designer Houses",
  },
  {
    key: SETTING_KEYS.designerEditHeading,
    label: "Designer edit — heading",
    type: "line",
    default: "The Designer Edit",
  },
];

export const EXTRA_EDIT_KEYS = EXTRA_EDIT_FIELDS.map((f) => f.key);
