import Link from "next/link";

const OPENED = 1960;

/**
 * Counted rather than written down, so the band does not quietly become wrong
 * on a January morning the way "Fifty years" did.
 */
const YEARS = new Date().getFullYear() - OPENED;

const MILESTONES = [
  { figure: String(OPENED), label: "The year we opened" },
  { figure: `${YEARS}`, label: "Years in the trade" },
  { figure: "60+", label: "Houses on the shelves" },
  { figure: "1", label: "Shop, and only one" },
];

/**
 * The full-bleed forest band. One dark interruption in an otherwise cream page
 * gives the scroll a centre of gravity — and it is where the shop's story,
 * rather than its stock, gets to speak.
 */
export function LegacyBand() {
  return (
    <section className="relative overflow-hidden bg-forest text-paper grain">
      <div className="mx-auto grid max-w-[1500px] gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-10 lg:py-28">
        <div className="deco-frame relative aspect-[5/4] overflow-hidden lg:order-last">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1517948430535-1e2469d314fe?w=1200&q=80&auto=format&fit=crop"
            alt="A pair of eyeglasses held up against an optician’s eye chart"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>

        <div>
          <p className="label-lg text-brass">Our Legacy</p>
          <h2 className="display mt-5 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.05]">
            On the Mall
            <br />
            <em className="text-brass-soft">since 1960.</em>
          </h2>

          <p className="mt-6 max-w-lg text-[0.95rem] leading-relaxed text-paper/70">
            Broadway has stood on the Mall at Mussoorie since 1960. One shop, not a chain,
            and there is no plan for a second. The shelves have changed more than the work
            has: they now hold houses you would otherwise go down to a city to try on. The
            fitting has not changed at all. An optician measures your face, and nothing is
            sold before that happens.
          </p>

          <dl className="mt-11 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4">
            {MILESTONES.map((milestone) => (
              <div key={milestone.figure} className="border-t border-paper/20 pt-4">
                <dt className="display text-3xl text-brass-soft">{milestone.figure}</dt>
                <dd className="mt-2 text-xs leading-relaxed text-paper/55">{milestone.label}</dd>
              </div>
            ))}
          </dl>

          <Link
            href="/about"
            className="label link-rule mt-11 inline-block text-brass-soft"
          >
            Read our story →
          </Link>
        </div>
      </div>
    </section>
  );
}
