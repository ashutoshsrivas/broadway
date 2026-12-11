import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageCopy, parseChapters } from "@/lib/page-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Story",
  description: "Broadway Opticians has fitted eyewear on the Mall at Mussoorie since 1960.",
};



export default async function AboutPage() {
  const copy = pageCopy(await getSettings());
  const CHAPTERS = parseChapters(copy("copy.about.chapters"));

  return (
    <>
      <PageHeader
        eyebrow={copy("copy.about.eyebrow")}
        title={
          <>
            {copy("copy.about.titleTop")} <em>{copy("copy.about.titleEm")}</em>
          </>
        }
        blurb={copy("copy.about.blurb")}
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
          <p className="label text-brass">{copy("copy.about.closingLabel")}</p>
          <h2 className="display mt-4 text-[clamp(1.85rem,4vw,3rem)]">
            {copy("copy.about.closingHeadingTop")} <em>{copy("copy.about.closingHeadingEm")}</em>.
          </h2>
          <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-soft">
            {copy("copy.about.closingBody")}
          </p>
          <Link href="/stores" className="btn-ink label mt-9 inline-block px-10 py-4">
            Find a Store
          </Link>
        </div>
      </section>
    </>
  );
}
