import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageCopy } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Returns & Exchange" };

export default async function ReturnsPage() {
  const copy = pageCopy(await getSettings());
  return (
    <>
      <EditSpot
        label="The masthead"
        keys={["copy.returns.eyebrow", "copy.returns.title", "copy.returns.blurb"]}
      >
        <PageHeader
          eyebrow={copy("copy.returns.eyebrow")}
          title={copy("copy.returns.title")}
          blurb={copy("copy.returns.blurb")}
        />
      </EditSpot>
      <Prose>
        <h2><T k="page.returns.the-14-day-window">The 14-day window</T></h2>
        <p>
          <T k="page.returns.return-any-unworn-frame-within">Return any unworn frame within</T> <strong><T k="page.returns.14-days-of-delivery">14 days of delivery</T></strong> <T k="page.returns.for-a-full-refund-or-an">for a full refund or
          an exchange. The frame must come back in its original case with the tags and brand
          paperwork intact.</T>
        </p>

        <h2><T k="page.returns.what-we-can-t-take-back">What we can&rsquo;t take back</T></h2>
        <ul>
          <li><T k="page.returns.eyewear-fitted-with-prescription-lenses-cut">Eyewear fitted with prescription lenses cut to your power</T></li>
          <li><T k="page.returns.contact-lenses-once-the-seal-is">Contact lenses, once the seal is broken</T></li>
          <li><T k="page.returns.anything-showing-wear-scratches-or-damage">Anything showing wear, scratches or damage</T></li>
        </ul>
        <p>
          Prescription lenses are ground for one person&rsquo;s eyes and cannot be resold — that is
          why they are final sale. If the power is wrong because of an error on our side, we remake
          them free.
        </p>

        <h2><T k="page.returns.how-to-start-a-return">How to start a return</T></h2>
        <p>
          <T k="page.returns.call-us-on-91-11-2341">Call us on +91 11 2341 2345 or email</T>{" "}
          <a href="mailto:care@broadwayopticals.com"><T k="page.returns.care-broadwayopticals-com">care@broadwayopticals.com</T></a> <T k="page.returns.with-your-order-number-we-ll">with your order
          number. We&rsquo;ll arrange a pickup where the courier serves, or you can walk into any
          Broadway store.</T>
        </p>

        <h2><T k="page.returns.refunds">Refunds</T></h2>
        <p>
          <T k="page.returns.once-your-return-reaches-us-and">Once your return reaches us and passes inspection, refunds are issued to the original
          payment method within</T> <strong><T k="page.returns.5-7-working-days">5–7 working days</T></strong><T k="page.returns.cash-on-delivery-orders-are-refunded">. Cash-on-delivery orders are
          refunded by bank transfer.</T>
        </p>

        <h2><T k="page.returns.free-adjustments-forever">Free adjustments, forever</T></h2>
        <p>
          <T k="page.returns.any-frame-bought-from-broadway-can">Any frame bought from Broadway can be cleaned, tightened and re-fitted free at any of our
          stores, for as long as you own it. No receipt needed.</T>
        </p>
      </Prose>
    </>
  );
}
