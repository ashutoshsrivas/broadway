import Link from "next/link";
import { LogoLockup } from "@/components/Logo";
import { Instagram, Facebook } from "@/components/Icons";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import type { ShopContact } from "@/lib/contact";
import { EditSpot } from "@/components/edit/EditSpot";
import { SETTING_KEYS } from "@/lib/settings";
import { T } from "@/components/edit/T";

/** The policy pages, as the shop lists them. */
const CUSTOMER_SERVICES = [
  { label: "Shipping Policy", href: "/shipping" },
  // Both of these used to go somewhere that said nothing about them --
  // authenticity to Our Story, warranty to Returns. They point at the page
  // that actually covers the two now. Two labels for one page on purpose:
  // people look for one word or the other, and the page answers both.
  { label: "Product Authenticity", href: "/authenticity" },
  { label: "Product Warranty", href: "/authenticity" },
  { label: "Return Policy", href: "/returns" },
  { label: "Privacy Policy", href: "/privacy" },
];

const SHOP_LINKS = [
  { label: "Sunglasses", href: "/shop?category=sunglasses" },
  { label: "Optical Eyewear", href: "/shop?category=optical-frame" },
  { label: "Shop by Brand", href: "/shop-by-brand" },
  { label: "Broadway at Home", href: "/broadway-at-home" },
  { label: "Gift Cards", href: "/gift-cards" },
];

/**
 * The footer, in the four columns the shop uses on its own site: who they
 * are, what they promise, how to reach them, and the newsletter.
 *
 * Everything in the contact column comes from the admin panel, so a change
 * of hours or a new number is a field rather than a deploy.
 */
/** A sprig of holly — two leaves and three berries, drawn small enough to
 *  be noticed rather than announced. Shown beside the copyright line while
 *  the festive trim and its small surprises are both switched on. */
function HollySprig() {
  return (
    <svg className="holly-sprig" viewBox="0 0 26 16" fill="none" aria-hidden="true">
      <path
        d="M12.5 9.4C10.8 5.6 7.4 3.4 3.4 3.6c-.5 3.4 1.1 6.6 4.2 7.9 1.7.7 3.5.7 4.9-.2Z"
        fill="#2E5442"
      />
      <path
        d="M13.4 9.1c1-4 4-6.8 7.9-7.4 1.1 3.3.1 6.7-2.6 8.6-1.5 1-3.3 1.4-4.9 1Z"
        fill="#1F3A2E"
      />
      <circle cx="13" cy="11.6" r="1.9" fill="#a8202e" />
      <circle cx="16.6" cy="12.8" r="1.6" fill="#7c1622" />
      <circle cx="9.7" cy="12.9" r="1.5" fill="#7c1622" />
    </svg>
  );
}

export function Footer({
  contact,
  festiveEggs = false,
}: {
  contact: ShopContact;
  /** The festive trim is up and the small surprises are switched on. */
  festiveEggs?: boolean;
}) {
  return (
    <footer className="relative mt-24 border-t border-line bg-ink text-paper grain">
      <div className="mx-auto max-w-[1500px] px-5 py-16 lg:px-10">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_1fr] lg:gap-10">
          {/* ── About ── */}
          <div>
            <LogoLockup className="h-8 w-auto text-paper" />
            <h2 className="label mt-6 text-brass"><T k="layout.footer.about-us">About Us</T></h2>
            <EditSpot label="About Us" keys={[SETTING_KEYS.footerAbout]}>
              <div className="mt-5 max-w-sm space-y-4 text-sm leading-relaxed text-paper/65">
                {contact.about.split(/\n{2,}/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </EditSpot>
          </div>

          {/* ── Customer services ── */}
          <nav>
            <h2 className="label text-brass"><T k="layout.footer.customer-services">Customer Services</T></h2>
            <ul className="mt-5 space-y-3">
              {CUSTOMER_SERVICES.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-paper/65 transition-colors hover:text-paper"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h2 className="label mt-9 text-brass"><T k="layout.footer.shop">Shop</T></h2>
            <ul className="mt-5 space-y-3">
              {SHOP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-paper/65 transition-colors hover:text-paper"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ── Contact ── */}
          <div>
            <h2 className="label text-brass"><T k="layout.footer.contact-us">Contact Us</T></h2>
            <EditSpot
              label="The shop's details"
              keys={[
                SETTING_KEYS.footerAddress,
                SETTING_KEYS.footerPhone,
                SETTING_KEYS.footerPhoneAlt,
                SETTING_KEYS.footerEmail,
                SETTING_KEYS.footerHours,
              ]}
            >
              <address className="mt-5 space-y-4 text-sm not-italic leading-relaxed text-paper/65">
                <p>{contact.address}</p>

                <p>
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                    className="transition-colors hover:text-paper"
                  >
                    {contact.phone}
                  </a>
                </p>

                {contact.phoneAlt && (
                  <p>
                    <a
                      href={`tel:${contact.phoneAlt.replace(/[^\d+]/g, "")}`}
                      className="transition-colors hover:text-paper"
                    >
                      {contact.phoneAlt}
                    </a>
                  </p>
                )}

                <p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="transition-colors hover:text-paper"
                  >
                    {contact.email}
                  </a>
                </p>

                <p className="whitespace-pre-line">{contact.hours}</p>
              </address>
            </EditSpot>

            {contact.mapsUrl && (
              <a
                href={contact.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="label-lg mt-7 inline-block text-paper transition-colors hover:text-brass"
              >
                <T k="layout.footer.google-map">Google Map</T>
              </a>
            )}

            <EditSpot
              label="Social links"
              keys={[
                SETTING_KEYS.footerInstagram,
                SETTING_KEYS.footerFacebook,
                SETTING_KEYS.footerMapsUrl,
              ]}
            >
              <div className="mt-7 flex gap-3">
                <a
                  href={contact.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="border border-paper/20 p-2.5 transition-colors hover:border-brass hover:text-brass"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href={contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="border border-paper/20 p-2.5 transition-colors hover:border-brass hover:text-brass"
                >
                  <Instagram className="h-4 w-4" />
                </a>
              </div>
            </EditSpot>
          </div>

          {/* ── Newsletter ── */}
          <div>
            <h2 className="label text-brass"><T k="layout.footer.keep-in-touch">Keep in Touch</T></h2>
            <p className="mt-5 text-sm leading-relaxed text-paper/60">
              <T k="layout.footer.new-arrivals-and-the-occasional-word">New arrivals and the occasional word from the counter. No more than that.</T>
            </p>
            <NewsletterForm email={contact.email} />
          </div>
        </div>

        {contact.isPlaceholder && (
          <p className="label mt-12 border border-dashed border-paper/25 px-4 py-3 text-[0.55rem] leading-relaxed text-paper/55">
            <T k="layout.footer.placeholder-details-set-the-shop-s">Placeholder details. Set the shop&rsquo;s real address, phone, email, opening hours and
            map link in Admin → Homepage → Footer &amp; Shipping.</T>
          </p>
        )}
      </div>

      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-3 px-5 py-5 text-xs text-paper/40 sm:flex-row lg:px-10">
          <p className="label flex items-center text-[0.6rem]">
            {festiveEggs && <HollySprig />}<T k="layout.footer.broadway-opticians">© Broadway Opticians</T>
          </p>
          <p className="label text-[0.6rem]"><T k="layout.footer.crafted-in-mussoorie">Crafted in Mussoorie</T></p>
        </div>
      </div>
    </footer>
  );
}
