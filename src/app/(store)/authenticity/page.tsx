import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/PageHeader";
import { getSettings, SETTING_KEYS } from "@/lib/settings";
import { productBlocks } from "@/lib/product-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Authenticity & Warranty",
  description:
    "Every frame Broadway Opticians sells comes directly from the house that made it or its authorised distributor in India, with at least a year against manufacturing defects.",
};

/**
 * Authenticity and warranty, as a page of its own.
 *
 * The footer has always listed "Product Authenticity" and "Product Warranty",
 * and they pointed at Our Story and at Returns — neither of which says a word
 * about either. The writing existed, but only folded into an accordion on a
 * product page, where nobody following a footer link would ever reach it.
 *
 * The words are not copied here. The page reads the same two settings the
 * product pages read, so the shop edits them once, under Policies, and both
 * places change together. A second copy would have drifted inside a month.
 */
export default async function AuthenticityPage() {
  const settings = await getSettings();
  const blocks = productBlocks(settings);
  const authenticity = blocks.find((b) => b.title.startsWith("Authenticity"));
  const afterSales = blocks.find((b) => b.title.startsWith("After-Sales"));

  return (
    <>
      <PageHeader
        eyebrow="Authenticity & Warranty"
        title={
          <>
            Bought from the house, <em>not from a middleman.</em>
          </>
        }
        blurb="What we stock, where it comes from, and what happens if something goes wrong with it."
      />

      <Prose>
        {authenticity && (
          <EditSpot
            label="Authenticity & warranty"
            keys={[SETTING_KEYS.productAuthenticity]}
          >
            <div>
              {authenticity.body.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </EditSpot>
        )}

        {afterSales && (
          <EditSpot label="After-sales service" keys={[SETTING_KEYS.productAfterSales]}>
            <div>
              <h2>{afterSales.title}</h2>
              {afterSales.body.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </EditSpot>
        )}

        <h2>
          <T k="page.authenticity.making-a-claim">Making a claim</T>
        </h2>
        <p>
          <T k="page.authenticity.bring-the-frame-and-the-invoice">
            Bring the frame and the invoice to any Broadway Opticians counter and we will open
            the claim for you and follow it up. If coming in is difficult, get in touch and we
            will arrange it from here.
          </T>
        </p>
        <p>
          <Link href="/contact">
            <T k="page.authenticity.get-in-touch">Get in touch</T>
          </Link>{" "}
          <T k="page.authenticity.or-read-our">or read our</T>{" "}
          <Link href="/returns">
            <T k="page.authenticity.returns-and-exchange-terms">returns and exchange terms</T>
          </Link>
          .
        </p>
      </Prose>
    </>
  );
}
