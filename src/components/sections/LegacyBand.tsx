import Link from "next/link";
import { parseFigures, type CopyReader } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";

/**
 * The full-bleed forest band. One dark interruption in an otherwise cream page
 * gives the scroll a centre of gravity — and it is where the shop's story,
 * rather than its stock, gets to speak.
 */
export function LegacyBand({ copy }: { copy: CopyReader }) {
  const milestones = parseFigures(copy("copy.home.legacy.figures"));

  return (
    <section className="relative overflow-hidden bg-forest text-paper grain">
      <div className="mx-auto grid max-w-[1500px] gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-10 lg:py-28">
        <EditSpot label="The photograph" keys={["copy.home.legacy.image", "copy.home.legacy.alt"]}>
          <div className="deco-frame relative aspect-[5/4] overflow-hidden lg:order-last">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={copy("copy.home.legacy.image")}
              alt={copy("copy.home.legacy.alt")}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </EditSpot>

        <div>
          <EditSpot
            label="The heading and paragraph"
            keys={[
              "copy.home.legacy.eyebrow",
              "copy.home.legacy.headingTop",
              "copy.home.legacy.headingEm",
              "copy.home.legacy.body",
            ]}
          >
            <p className="label-lg text-brass">{copy("copy.home.legacy.eyebrow")}</p>
            <h2 className="display mt-5 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.05]">
              {copy("copy.home.legacy.headingTop")}
              <br />
              <em className="text-brass-soft">{copy("copy.home.legacy.headingEm")}</em>
            </h2>

            <p className="mt-6 max-w-lg text-[0.95rem] leading-relaxed text-paper/70">
              {copy("copy.home.legacy.body")}
            </p>
          </EditSpot>

          <EditSpot label="The four figures" keys={["copy.home.legacy.figures"]}>
            <dl className="mt-11 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4">
              {milestones.map((milestone) => (
                <div key={milestone.figure} className="border-t border-paper/20 pt-4">
                  <dt className="display text-3xl text-brass-soft">{milestone.figure}</dt>
                  <dd className="mt-2 text-xs leading-relaxed text-paper/55">{milestone.label}</dd>
                </div>
              ))}
            </dl>
          </EditSpot>

          <EditSpot label="The link under the band" keys={["copy.home.legacy.linkLabel"]}>
            <Link href="/about" className="label link-rule mt-11 inline-block text-brass-soft">
              {copy("copy.home.legacy.linkLabel")}
            </Link>
          </EditSpot>
        </div>
      </div>
    </section>
  );
}
