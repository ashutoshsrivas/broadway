import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageCopy, parseChapters } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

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
      <EditSpot
        label="The masthead"
        keys={[
          "copy.about.eyebrow",
          "copy.about.titleTop",
          "copy.about.titleEm",
          "copy.about.blurb",
        ]}
      >
        <PageHeader
          eyebrow={copy("copy.about.eyebrow")}
          title={
            <>
              {copy("copy.about.titleTop")} <em>{copy("copy.about.titleEm")}</em>
            </>
          }
          blurb={copy("copy.about.blurb")}
        />
      </EditSpot>

      <div className="mx-auto max-w-[1500px] px-5 lg:px-10">
        <EditSpot label="The wide photograph" keys={["copy.about.image", "copy.about.imageAlt"]}>
          <div className="relative aspect-[21/9] overflow-hidden bg-paper-sunk">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={copy("copy.about.image")}
              alt={copy("copy.about.imageAlt")}
              className="h-full w-full object-cover"
            />
          </div>
        </EditSpot>

        <EditSpot label="The story, chapter by chapter" keys={["copy.about.chapters"]}>
          <ol className="mt-20 grid gap-x-12 gap-y-14 pb-24 md:grid-cols-2">
            {CHAPTERS.map((chapter) => (
              <li key={chapter.kicker} className="border-t border-line pt-7">
                <p className="display text-4xl text-brass">{chapter.kicker}</p>
                <h2 className="display mt-4 text-2xl">{chapter.title}</h2>
                <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-soft">{chapter.body}</p>
              </li>
            ))}
          </ol>
        </EditSpot>
      </div>

      <section className="border-y border-line bg-paper-raised">
        <EditSpot
          label="The closing band"
          keys={[
            "copy.about.closingLabel",
            "copy.about.closingHeadingTop",
            "copy.about.closingHeadingEm",
            "copy.about.closingBody",
          ]}
        >
          <div className="mx-auto max-w-2xl px-5 py-20 text-center">
            <p className="label text-brass">{copy("copy.about.closingLabel")}</p>
            <h2 className="display mt-4 text-[clamp(1.85rem,4vw,3rem)]">
              {copy("copy.about.closingHeadingTop")} <em>{copy("copy.about.closingHeadingEm")}</em>.
            </h2>
            <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-soft">
              {copy("copy.about.closingBody")}
            </p>
            <Link href="/stores" className="btn-ink label mt-9 inline-block px-10 py-4">
              <T k="page.about.find-a-store">Find a Store</T>
            </Link>
          </div>
        </EditSpot>
      </section>
    </>
  );
}
