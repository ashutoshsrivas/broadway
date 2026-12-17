import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/PageHeader";
import { T } from "@/components/edit/T";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Privacy Policy" title="How we handle your data" />
      <Prose>
        <h2><T k="page.privacy.what-we-collect">What we collect</T></h2>
        <p>
          When you buy from us we collect your name, email, phone number and shipping address, and
          the details of what you ordered. If you send us a prescription, we hold that too. When you
          create an account we store your password only as a one-way hash — we cannot read it.
        </p>

        <h2><T k="page.privacy.payments">Payments</T></h2>
        <p>
          <T k="page.privacy.online-payments-are-handled-entirely-by">Online payments are handled entirely by</T> <strong><T k="page.privacy.razorpay">Razorpay</T></strong><T k="page.privacy.your-card-upi-and-banking-details">. Your card, UPI and
          banking details go to them, never to us — we only ever see a payment reference and whether
          the payment succeeded.</T>
        </p>

        <h2><T k="page.privacy.what-we-use-it-for">What we use it for</T></h2>
        <ul>
          <li><T k="page.privacy.fulfilling-and-delivering-your-order">Fulfilling and delivering your order</T></li>
          <li><T k="page.privacy.confirming-your-prescription-before-we-cut">Confirming your prescription before we cut lenses</T></li>
          <li><T k="page.privacy.handling-returns-exchanges-and-warranty-claims">Handling returns, exchanges and warranty claims</T></li>
          <li><T k="page.privacy.answering-you-when-you-contact-us">Answering you when you contact us</T></li>
        </ul>

        <h2><T k="page.privacy.who-we-share-it-with">Who we share it with</T></h2>
        <p>
          Only the couriers who deliver your order and the payment gateway that takes your money.
          We do not sell your data, and we do not share it for anyone else&rsquo;s advertising.
        </p>

        <h2><T k="page.privacy.how-long-we-keep-it">How long we keep it</T></h2>
        <p>
          Order records are kept as long as Indian tax and accounting law requires. You can ask us
          to delete your account and any data we are not legally required to keep.
        </p>

        <h2><T k="page.privacy.your-choices">Your choices</T></h2>
        <p>
          <T k="page.privacy.write-to">Write to</T> <a href="mailto:info@broadwayopticians.com"><T k="page.privacy.info-broadwayopticians-com">info@broadwayopticians.com</T></a> <T k="page.privacy.to-see-correct-or-delete-the">to see,
          correct or delete the data we hold about you.</T>
        </p>
      </Prose>
    </>
  );
}
