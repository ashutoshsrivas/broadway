import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageCopy, parseChapters } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Founded in 1960, Broadway Opticians is a niche eyewear boutique in the foothills of the Himalayas, at Mussoorie.",
};

export default async function AboutPage() {
  const copy = pageCopy(await getSettings());
  const CHAPTERS = parseChapters(copy("copy.about.chapters"));
  // Blank lines start a new paragraph, so the shop can write two or three
  // without needing a field each.
  const paragraphs = (raw: string) =>
    raw.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const STORY = paragraphs(copy("copy.about.story"));
  const MISSION = paragraphs(copy("copy.about.missionBody"));
  const QUOTE = copy("copy.about.quote").trim();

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

        {/* The shop's own account of itself. Set in one measured column
            rather than across the full width -- a hundred words of prose at
            1500px is a line length nobody finishes. */}
        <EditSpot label="The main paragraph" keys={["copy.about.story"]}>
          <div className="mx-auto mt-16 max-w-3xl lg:mt-20">
            {STORY.map((paragraph, i) => (
              <p
                key={i}
                className="mt-5 text-[1.05rem] leading-[1.85] text-ink-soft first:mt-0"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </EditSpot>

        {/* The quotation. Empty and the whole block goes, rules and all --
            a lone attribution under nothing is worse than no quote. */}
        {QUOTE && (
          <EditSpot
            label="The quotation"
            keys={["copy.about.quote", "copy.about.quoteBy"]}
          >
            <figure className="mx-auto mt-16 max-w-3xl border-y border-line py-12 text-center lg:mt-20">
              <blockquote className="display text-[clamp(1.35rem,3vw,2rem)] italic leading-[1.5]">
                &ldquo;{QUOTE}&rdquo;
              </blockquote>
              {copy("copy.about.quoteBy") && (
                <figcaption className="label mt-6 text-brass">
                  {copy("copy.about.quoteBy")}
                </figcaption>
              )}
            </figure>
          </EditSpot>
        )}

        <EditSpot
          label="Our Mission"
          keys={["copy.about.missionHeading", "copy.about.missionBody"]}
        >
          <div className="mx-auto mt-16 max-w-3xl lg:mt-20">
            <h2 className="display text-[clamp(1.6rem,3.5vw,2.25rem)]">
              {copy("copy.about.missionHeading")}
            </h2>
            {MISSION.map((paragraph, i) => (
              <p key={i} className="mt-5 text-[1.05rem] leading-[1.85] text-ink-soft">
                {paragraph}
              </p>
            ))}
          </div>
        </EditSpot>

        {/* Optional extra blocks. Nothing written, nothing rendered. */}
        {CHAPTERS.length > 0 && (
          <EditSpot label="Extra blocks" keys={["copy.about.chapters"]}>
            <ol className="mt-20 grid gap-x-12 gap-y-14 md:grid-cols-2">
              {CHAPTERS.map((chapter) => (
                <li key={chapter.kicker} className="border-t border-line pt-7">
                  <p className="display text-4xl text-brass">{chapter.kicker}</p>
                  <h2 className="display mt-4 text-2xl">{chapter.title}</h2>
                  <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-soft">
                    {chapter.body}
                  </p>
                </li>
              ))}
            </ol>
          </EditSpot>
        )}

        <div className="pb-24" />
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
