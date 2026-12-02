import Link from "next/link";
import { Instagram, Facebook } from "@/components/Icons";
import type { ShopContact } from "@/lib/contact";

const DEFAULT_HEADING = "Something worth the wait.";
const DEFAULT_MESSAGE =
  "Broadway Opticals is putting the finishing touches to its new shop. Until then our doors on The Mall are open seven days a week, and we are a phone call away.";

/**
 * The holding page, shown in place of the whole storefront while the shop is
 * not ready to be seen.
 *
 * It is a shop front, not an error page: the house's own name, a line about
 * why the door is shut, and every way of reaching them that the footer
 * carries. Someone who arrives here should still be able to buy a frame by
 * picking up the phone, which is the only thing that makes a holding page
 * worth having rather than a maintenance notice.
 *
 * Deliberately self-contained — no header, no nav, no footer. Those are the
 * parts of the site that are being withheld, and leaving a navigation bar on
 * a page whose whole purpose is that there is nothing to navigate to would
 * undo the point of it.
 */
export function ComingSoon({
  heading,
  message,
  note,
  contact,
}: {
  heading?: string | null;
  message?: string | null;
  note?: string | null;
  contact: ShopContact;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-ink px-6 py-20 text-paper">
      <div className="w-full max-w-xl text-center">
        <Link href="/" className="inline-block">
          <span className="display block text-[clamp(1.6rem,6vw,2.4rem)] leading-none tracking-[0.18em]">
            BROADWAY
          </span>
          <span className="label mt-2 block text-[0.6rem] text-brass">Opticals</span>
        </Link>

        <span aria-hidden="true" className="mx-auto mt-10 block h-px w-16 bg-brass/50" />

        <h1 className="display mt-10 text-[clamp(1.9rem,7vw,3.2rem)] leading-[1.08]">
          {heading?.trim() || DEFAULT_HEADING}
        </h1>

        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-paper/70">
          {message?.trim() || DEFAULT_MESSAGE}
        </p>

        {note?.trim() && <p className="label mt-7 text-brass-soft">{note.trim()}</p>}

        {/* Every way of reaching the shop that the footer would have carried.
            Each one is rendered only if it has been filled in, so a shop that
            has not set a second number does not get an empty line. */}
        <div className="mt-12 space-y-2.5 text-sm text-paper/70">
          {contact.address && <p>{contact.address}</p>}

          <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            {contact.phone && (
              <a
                href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}
                className="transition-colors hover:text-paper"
              >
                {contact.phone}
              </a>
            )}
            {contact.phoneAlt && (
              <a
                href={`tel:${contact.phoneAlt.replace(/[^+\d]/g, "")}`}
                className="transition-colors hover:text-paper"
              >
                {contact.phoneAlt}
              </a>
            )}
          </p>

          {contact.email && (
            <p>
              <a
                href={`mailto:${contact.email}`}
                className="transition-colors hover:text-paper"
              >
                {contact.email}
              </a>
            </p>
          )}

          {contact.hours && (
            <p className="whitespace-pre-line text-paper/50">{contact.hours}</p>
          )}
        </div>

        {(contact.facebook || contact.instagram) && (
          <div className="mt-9 flex items-center justify-center gap-4">
            {contact.facebook && (
              <a
                href={contact.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center border border-paper/25 text-paper/70 transition-colors hover:border-brass hover:text-brass"
              >
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {contact.instagram && (
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center border border-paper/25 text-paper/70 transition-colors hover:border-brass hover:text-brass"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
