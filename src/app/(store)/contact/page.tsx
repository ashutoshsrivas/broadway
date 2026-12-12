import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MessageCircle, MapPin } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getSettings, SETTING_KEYS } from "@/lib/settings";
import { getContact } from "@/lib/contact";
import { pageCopy } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { waNumber } from "@/lib/whatsapp";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Talk to a Broadway Opticians optician about frames, lenses or an existing order.",
};

/**
 * Built from the shop's own details rather than written here. These were
 * invented stand-ins -- a Delhi landline, a WhatsApp number and an address
 * that belong to nobody -- and an invented telephone number on a Contact page
 * is the one piece of placeholder copy a customer will actually act on.
 */
function channels(contact: ReturnType<typeof getContact>, whatsapp: string | null) {
  const digits = (v: string) => v.replace(/[^\d+]/g, "");
  return [
    {
      icon: Phone,
      label: "Call us",
      value: contact.phone,
      href: `tel:${digits(contact.phone)}`,
      note: contact.phoneAlt ? `Or ${contact.phoneAlt}` : "During shop hours",
    },
    ...(whatsapp
      ? [
          {
            icon: MessageCircle,
            label: "WhatsApp",
            value: whatsapp,
            href: `https://wa.me/${waNumber(whatsapp)}`,
            note: "Fastest for order updates",
          },
        ]
      : []),
    {
      icon: Mail,
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
      note: "We reply within one working day",
    },
  ];
}

export default async function ContactPage() {
  const settings = await getSettings();
  const contact = getContact(settings);
  const copy = pageCopy(settings);
  const whatsapp = settings[SETTING_KEYS.whatsappNumber]?.trim() || null;
  const CHANNELS = channels(contact, whatsapp);

  return (
    <>
      <EditSpot
        label="The masthead"
        keys={[
          "copy.contact.eyebrow",
          "copy.contact.titleTop",
          "copy.contact.titleEm",
          "copy.contact.blurb",
        ]}
      >
        <PageHeader
          eyebrow={copy("copy.contact.eyebrow")}
          title={
            <>
              {copy("copy.contact.titleTop")} <em>{copy("copy.contact.titleEm")}</em>
            </>
          }
          blurb={copy("copy.contact.blurb")}
        />
      </EditSpot>

      <div className="mx-auto max-w-[1500px] px-5 pb-24 lg:px-10">
        <ul className={`grid gap-5 ${CHANNELS.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {CHANNELS.map(({ icon: Icon, label, value, href, note }) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="group block h-full border border-line bg-paper-raised p-7 transition-colors hover:border-brass"
              >
                <Icon className="h-6 w-6 text-brass" strokeWidth={1.2} />
                <p className="label mt-5 text-ink-muted">{label}</p>
                <p className="display mt-2 text-xl transition-colors group-hover:text-brass">
                  {value}
                </p>
                <p className="mt-2.5 text-xs text-ink-muted">{note}</p>
              </a>
            </li>
          ))}
        </ul>

        <div className="deco-frame mt-5 border border-line bg-paper-raised p-9">
          <MapPin className="h-6 w-6 text-brass" strokeWidth={1.2} />
          <h2 className="display mt-5 text-2xl"><T k="page.contact.visit-the-shop">Visit the shop</T></h2>
          <p className="mt-3 max-w-md whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-soft">
            {contact.address}
            {"\n"}
            {contact.hours}
          </p>
          <Link href="/stores" className="label link-rule mt-6 inline-block text-ink-soft">
            <T k="page.contact.find-the-store">Find the store →</T>
          </Link>
        </div>
      </div>
    </>
  );
}
