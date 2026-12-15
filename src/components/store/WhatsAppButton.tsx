import Link from "next/link";
import { T } from "@/components/edit/T";
import { waNumber } from "@/lib/whatsapp";

/**
 * The floating "Contact us" pill, bottom right of every storefront page.
 *
 * Shaped like the admin's own edit pill on purpose -- the shop asked for that
 * look, and the two are the only things on the site that float over the
 * corner, so matching them keeps the corner from looking like two unrelated
 * add-ons. The admin pill moves up out of the way when both are on screen;
 * see .edit-toggle in globals.css.
 *
 * Renders nothing when no number is set, rather than a button that opens
 * WhatsApp with nobody on the other end.
 */
export function WhatsAppButton({ number, message }: { number?: string | null; message?: string | null }) {
  const digits = waNumber(number);
  if (!digits) return null;

  const text = (message ?? "").trim() || "Hi Broadway Opticians — I would like to ask about a frame.";
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-pill"
      aria-label="Contact us on WhatsApp"
    >
      {/* A handset inside a speech bubble: the conventional shorthand for
          messaging, drawn here rather than pulled from a brand asset pack. */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 1.9a8.1 8.1 0 0 1 0 16.2 8 8 0 0 1-4.1-1.1l-.3-.2-2.6.7.7-2.5-.2-.3A8.1 8.1 0 0 1 12 3.9Z" />
        <path d="M9.5 7.3c-.2-.5-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3c-.3.3-.9.8-.9 2s.9 2.3 1 2.5c.1.2 1.7 2.8 4.3 3.8 2.1.8 2.6.7 3 .6.5 0 1.4-.5 1.6-1.1.2-.6.2-1.1.1-1.2l-.5-.3-1.6-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.4-.5.2-.4v-.4l-.7-1.8Z" />
      </svg>
      <span>
        <T k="store.whatsappbutton.contact-us">Contact us</T>
      </span>
    </Link>
  );
}
