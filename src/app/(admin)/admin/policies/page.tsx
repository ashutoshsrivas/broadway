import { getSettings, SETTING_KEYS } from "@/lib/settings";
import { ProductCopySettings } from "@/components/admin/ProductCopySettings";
import { UiTextManager } from "@/components/admin/UiTextManager";
import { UI_AREAS } from "@/lib/ui-text.generated";

export const dynamic = "force-dynamic";
export const metadata = { title: "Policies" };

/**
 * Everything the shop promises in writing, in one place.
 *
 * The wording was already editable -- the product blocks from the homepage
 * screen, the policy pages from Website Text -- but it was in two places and
 * neither was called Policies, so nobody looking for the returns window
 * would have found it. The settings behind these fields have not changed;
 * only where they are gathered.
 */
const PAGE_AREAS = ["Shipping page", "Returns page", "Terms page", "Privacy page"];

export default async function AdminPoliciesPage() {
  const settings = await getSettings();
  const pageAreas = UI_AREAS.filter((a) => PAGE_AREAS.includes(a.area));

  return (
    <div className="pb-24">
      <p className="label text-brass">The shop&rsquo;s word</p>
      <h1 className="display mt-3 text-4xl">Policies</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Authenticity, warranty, care, shipping, returns and privacy &mdash; the promises the shop
        makes about everything it sells. A box left empty keeps the wording the site ships with,
        shown greyed out inside it.
      </p>
      <hr className="rule-deco mt-6 mb-8" />

      <section>
        <h2 className="label-lg">On Every Product Page</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
          These appear as folded sections on every product, under the specifications &mdash;
          Authenticity &amp; Warranty, Product Care, Shipping &amp; Returns and After-Sales.
          Written once here rather than per product: changing a returns window should not mean
          editing four hundred frames.
        </p>
        <hr className="rule-deco mt-5 mb-6" />
        <ProductCopySettings settings={settings} />
      </section>

      <section className="mt-16">
        <h2 className="label-lg">The Policy Pages</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
          The Shipping, Returns, Terms and Privacy pages, line by line. Search the wording
          itself &mdash; typing <em>refund</em> finds every place the site says it. These are the
          same fields as under Website Text, gathered here so the shop&rsquo;s written policy is
          in one place.
        </p>
        <hr className="rule-deco mt-5 mb-6" />
        <UiTextManager areas={pageAreas} values={settings as Record<string, string>} />
      </section>

      <p className="mt-12 border-t border-line pt-5 text-xs leading-relaxed text-ink-muted">
        Shipping charges, the free-delivery threshold and the returns window itself are numbers
        rather than wording, and live under Homepage &rarr; Shipping &amp; Returns. Changing them
        there changes them everywhere they are quoted. Key:{" "}
        <code className="text-ink-soft">{SETTING_KEYS.productAuthenticity}</code> and its three
        neighbours.
      </p>
    </div>
  );
}
