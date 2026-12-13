import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { getShipping } from "@/lib/contact";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Shipping" };

export default async function ShippingPage() {
  const shipping = getShipping(await getSettings());

  return (
    <>
      <PageHeader
        eyebrow="Shipping"
        title="Getting your eyewear to you"
        blurb="Standard delivery is free, anywhere in India, on every order. Express costs ₹500."
      />
      <Prose>
        <h2><T k="page.shipping.regular-shipping">Regular shipping</T></h2>
        <p>
          <T k="page.shipping.regular-delivery-takes">Regular delivery takes</T> <strong>{shipping.regular}</strong> <T k="page.shipping.once-your-order-leaves-us">once your order leaves us.</T>
        </p>

        <h2><T k="page.shipping.express-shipping">Express shipping</T></h2>
        {shipping.expressIsPlaceholder ? (
          <p>
            <T k="page.shipping.express-delivery-is-available-the-cost">Express delivery is available. The cost and the delivery window are still being
            confirmed — call the store and we will quote it for your pin code.</T>
          </p>
        ) : (
          <p>
            <T k="page.shipping.express-delivery-costs">Express delivery costs</T> <strong>{shipping.expressCost}</strong> <T k="page.shipping.and-arrives-in">and arrives in</T>{" "}
            <strong>{shipping.expressTime}</strong><T k="page.shipping.choose-it-at-checkout">. Choose it at checkout.</T>
          </p>
        )}

        <h2><T k="page.shipping.dispatch">Dispatch</T></h2>
        <p>
          <T k="page.shipping.ready-to-wear-frames-and-sunglasses">Ready-to-wear frames and sunglasses leave our Delhi warehouse within</T>{" "}
          <strong><T k="page.shipping.1-2-working-days">1–2 working days</T></strong><T k="page.shipping.orders-that-need-prescription-lenses-are">. Orders that need prescription lenses are cut to your
          power first and dispatch in</T> <strong><T k="page.shipping.4-7-working-days">4–7 working days</T></strong> <T k="page.shipping.our-team-will-call-to-confirm">— our team will call to
          confirm your prescription before we start.</T>
        </p>

        <h2><T k="page.shipping.delivery-times">Delivery times</T></h2>
        <ul>
          <li><T k="page.shipping.delhi-ncr-1-2-working-days">Delhi NCR — 1–2 working days after dispatch</T></li>
          <li><T k="page.shipping.metro-cities-2-4-working-days">Metro cities — 2–4 working days</T></li>
          <li><T k="page.shipping.rest-of-india-4-7-working">Rest of India — 4–7 working days</T></li>
        </ul>

        <h2><T k="page.shipping.charges">Charges</T></h2>
        <p>
          <T k="page.shipping.standard-delivery-is-free-anywhere-in-india">Standard delivery is
          free, anywhere in India, whatever the order comes to. Express is ₹500, and it is the
          only thing delivery can cost you.</T>
        </p>
        <p>
          <T k="page.shipping.orders-going-abroad-may-attract-customs">Orders going abroad may
          attract customs duty on arrival. That is set by the destination country, collected by
          them rather than by us, and is not included in what you pay here.</T>
        </p>

        <h2><T k="page.shipping.tracking">Tracking</T></h2>
        <p>
          <T k="page.shipping.you-ll-get-a-tracking-link">You&rsquo;ll get a tracking link by SMS and email the moment your parcel is handed to the
          courier. You can also see the current status of every order under</T>{" "}
          <a href="/account/orders"><T k="page.shipping.my-orders">My Orders</T></a>.
        </p>

        <h2><T k="page.shipping.cash-on-delivery">Cash on Delivery</T></h2>
        <p>
          <T k="page.shipping.available-across-india-on-orders-up">Available across India on orders up to ₹50,000. Please keep the exact amount ready — our
          couriers cannot always make change.</T>
        </p>
      </Prose>
    </>
  );
}
