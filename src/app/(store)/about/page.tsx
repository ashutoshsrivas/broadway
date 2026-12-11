import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Our Story",
  description: "Broadway Opticians has fitted eyewear on the Mall at Mussoorie since 1960.",
};

/**
 * Four blocks, and only one date in them.
 *
 * What stood here was a timeline -- 1974, 1991, 2008 -- with a hand lathe, a
 * first European frame and a digital surfacing machine, none of which anyone
 * can vouch for. The shop's own words say one thing with certainty: founded
 * 1960, at Mussoorie. So that is the only year printed here. The rest is the
 * place, the shelves and the fitting, which are true today and do not need a
 * date to be worth reading.
 *
 * If the shop wants its real milestones here -- who opened it, when the first
 * house arrived, when it moved if it moved -- they go in this list. Inventing
 * them again would be worse than leaving them out.
 */
const CHAPTERS = [
  {
    kicker: "1960",
    title: "The year on the door",
    body: "Broadway has been fitting eyewear at Mussoorie since 1960. The town was quieter then and is busier now. The work has not moved much either way: somebody looks at your eyes, and somebody fits the frame that follows.",
  },
  {
    kicker: "The Mall",
    title: "A shop in the hills",
    body: "We are on the Mall, the road that runs the length of the town, in the foothills of the Himalayas. Mussoorie gets called the Queen of Hills. It is not where most people expect to find the houses we carry, which is half the pleasure of keeping them here.",
  },
  {
    kicker: "The shelves",
    title: "Chosen one at a time",
    body: "Sixty-odd houses, picked individually rather than taken as a package. A name on a temple is not a reason to stock it. If a frame does not suit your face we will tell you, even when it is the expensive one and you have already decided you like it.",
  },
  {
    kicker: "The fitting",
    title: "Before anything is cut",
    body: "An optician measures first. The width of your face, the bridge, where the frame sits on your ear, how your eye lines up behind the lens. Everything after that is grinding and fitting. It is why we would rather you walked in, and why we will come to you if you cannot.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="Our Story"
        title={
          <>
            On the Mall since <em>1960.</em>
          </>
        }
        blurb="One shop, in a hill town, carrying houses you would expect to find in a city. We have been doing it since 1960."
      />

      <div className="mx-auto max-w-[1500px] px-5 lg:px-10">
        <div className="relative aspect-[21/9] overflow-hidden bg-paper-sunk">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1534078477103-9f6a18b3a5e2?w=1800&q=80&auto=format&fit=crop"
            alt="A wall of eyewear frames in the Broadway Opticians showroom"
            className="h-full w-full object-cover"
          />
        </div>

        <ol className="mt-20 grid gap-x-12 gap-y-14 pb-24 md:grid-cols-2">
          {CHAPTERS.map((chapter) => (
            <li key={chapter.kicker} className="border-t border-line pt-7">
              <p className="display text-4xl text-brass">{chapter.kicker}</p>
              <h2 className="display mt-4 text-2xl">{chapter.title}</h2>
              <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-soft">{chapter.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <section className="border-y border-line bg-paper-raised">
        <div className="mx-auto max-w-2xl px-5 py-20 text-center">
          <p className="label text-brass">Come and See</p>
          <h2 className="display mt-4 text-[clamp(1.85rem,4vw,3rem)]">
            The fitting is the <em>whole thing</em>.
          </h2>
          <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-soft">
            Book a complimentary eye test at the shop and let an optician measure what a
            website never can.
          </p>
          <Link href="/stores" className="btn-ink label mt-9 inline-block px-10 py-4">
            Find a Store
          </Link>
        </div>
      </section>
    </>
  );
}
