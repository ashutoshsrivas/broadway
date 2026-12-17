import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/PageHeader";
import { T } from "@/components/edit/T";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Terms of Service" title="Terms of service" />
      <Prose>
        <p>
          <T k="page.terms.these-terms-govern-your-use-of">These terms govern your use of broadwayopticians.com and any purchase you make through it.
          By placing an order you accept them.</T>
        </p>

        <h2><T k="page.terms.orders-and-pricing">Orders and pricing</T></h2>
        <p>
          All prices are in Indian Rupees and include applicable taxes. We price every order on our
          own servers at the moment it is placed — the amount shown at checkout is what you pay. If
          a product is listed at an obviously incorrect price, we may cancel the order and refund
          you in full rather than fulfil it.
        </p>

        <h2><T k="page.terms.prescriptions">Prescriptions</T></h2>
        <p>
          Prescription lenses are made to the power you supply or to the reading taken at one of our
          stores. Please make sure any prescription you send us is current and complete. We may call
          to confirm details before cutting lenses.
        </p>

        <h2><T k="page.terms.availability">Availability</T></h2>
        <p>
          Stock is held per colourway and can sell out between the moment you add a frame to your
          bag and the moment you check out. If we cannot fulfil an order we will contact you and
          refund it in full.
        </p>

        <h2><T k="page.terms.authenticity">Authenticity</T></h2>
        <p>
          <T k="page.terms.every-frame-we-sell-is-sourced">Every frame we sell is sourced from the brand or its authorised Indian distributor and
          carries the manufacturer&rsquo;s warranty.</T>
        </p>

        <h2><T k="page.terms.your-account">Your account</T></h2>
        <p>
          <T k="page.terms.you-are-responsible-for-keeping-your">You are responsible for keeping your password confidential. Tell us at once if you think
          someone else has used your account.</T>
        </p>

        <h2><T k="page.terms.governing-law">Governing law</T></h2>
        <p>
          <T k="page.terms.these-terms-are-governed-by-the">These terms are governed by the laws of India, and the courts at New Delhi have exclusive
          jurisdiction over any dispute arising from them.</T>
        </p>
      </Prose>
    </>
  );
}
