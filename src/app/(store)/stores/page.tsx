import type { Metadata } from "next";
import { Phone, Clock, MapPin, Mail } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { getContact } from "@/lib/contact";
import { pageCopy } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find the Store",
  description:
    "Broadway Opticians on the Mall at Mussoorie. Complimentary eye tests, lens consultation and frame fitting.",
};

/**
 * One shop, and its details come from the admin.
 *
 * This page used to list six invented branches across Delhi, from a hard-coded
 * table. There is one Broadway, it is on the Mall at Mussoorie, and its
 * address, phone and hours are already written on the contact screen — so they
 * are read from there rather than kept a second time here, where the two
 * copies would quietly drift apart the first time the number changed.
 */
export default async function StoresPage() {
  const settings = await getSettings();
  const contact = getContact(settings);
  const copy = pageCopy(settings);

  const mapsUrl =
    contact.mapsUrl ||
    `https://maps.google.com/?q=${encodeURIComponent(`Broadway Opticians ${contact.address}`)}`;

  return (
    <>
      <EditSpot
        label="The masthead"
        keys={[
          "copy.stores.eyebrow",
          "copy.stores.titleTop",
          "copy.stores.titleEm",
          "copy.stores.blurb",
        ]}
      >
        <PageHeader
          eyebrow={copy("copy.stores.eyebrow")}
          title={
            <>
              {copy("copy.stores.titleTop")} <em>{copy("copy.stores.titleEm")}</em>
            </>
          }
          blurb={copy("copy.stores.blurb")}
        />
      </EditSpot>

      <div className="mx-auto max-w-[760px] px-5 pb-24 lg:px-10">
        <div className="deco-frame border border-brass/50 bg-paper-raised p-8 sm:p-10">
          <p className="label mb-4 text-brass"><T k="page.stores.since-1960">Since 1960</T></p>
          <h2 className="display text-3xl"><T k="page.stores.broadway-opticians">Broadway Opticians</T></h2>

          <dl className="mt-6 space-y-4 text-sm text-ink-soft">
            <div className="flex gap-3">
              <dt className="sr-only"><T k="page.stores.address">Address</T></dt>
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" strokeWidth={1.5} />
              <dd className="leading-relaxed">{contact.address}</dd>
            </div>

            <div className="flex gap-3">
              <dt className="sr-only"><T k="page.stores.phone">Phone</T></dt>
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brass" strokeWidth={1.5} />
              <dd className="leading-relaxed">
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-ink">
                  {contact.phone}
                </a>
                {contact.phoneAlt && (
                  <>
                    {" · "}
                    <a
                      href={`tel:${contact.phoneAlt.replace(/\s/g, "")}`}
                      className="hover:text-ink"
                    >
                      {contact.phoneAlt}
                    </a>
                  </>
                )}
              </dd>
            </div>

            <div className="flex gap-3">
              <dt className="sr-only"><T k="page.stores.email">Email</T></dt>
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brass" strokeWidth={1.5} />
              <dd className="leading-relaxed">
                <a href={`mailto:${contact.email}`} className="hover:text-ink">
                  {contact.email}
                </a>
              </dd>
            </div>

            <div className="flex gap-3">
              <dt className="sr-only"><T k="page.stores.hours">Hours</T></dt>
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brass" strokeWidth={1.5} />
              <dd className="whitespace-pre-line leading-relaxed">{contact.hours}</dd>
            </div>
          </dl>

          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="label link-rule mt-8 inline-block text-ink-soft"
          >
            <T k="page.stores.get-directions">Get directions →</T>
          </a>
        </div>
      </div>
    </>
  );
}
