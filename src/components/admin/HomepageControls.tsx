"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { NumberField } from "@/components/admin/NumberField";
import { SETTING_KEYS } from "@/lib/settings";

type Settings = Partial<Record<string, string>>;

/**
 * The homepage switches: the notice strip, how long a frame counts as new,
 * which form the category boxes take and how many cards a phone shows.
 *
 * Everything here saves immediately. The shop is meant to be able to change
 * any of it between two customers walking in.
 */
export function HomepageControls({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);

  const [stripOn, setStripOn] = useState(
    (settings[SETTING_KEYS.announcementEnabled] ?? "1") === "1"
  );
  const [notices, setNotices] = useState(settings[SETTING_KEYS.announcementNotices] ?? "");
  // Off unless the row has been switched on: no default, so an absent setting
  // means absent band.
  const [logoRow, setLogoRow] = useState(
    (settings[SETTING_KEYS.logoRowEnabled] ?? "") === "1"
  );
  const [mode, setMode] = useState(settings[SETTING_KEYS.categoryBoxesMode] ?? "hidden");
  const [heroStyle, setHeroStyle] = useState(settings[SETTING_KEYS.heroStyle] ?? "lookbook");
  const [tabs, setTabs] = useState(settings[SETTING_KEYS.newArrivalsTabs] ?? "logo");

  const save = async (key: string, value: string) => {
    setSaving(key);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value }),
    });
    setSaving(null);
    if (!res.ok) {
      toast.error("Could not save.");
      router.refresh();
      return;
    }
    toast.success("Saved");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* ── The hero ────────────────────────────────────────────────────── */}
      <div className="border border-line bg-paper-raised p-5">
        <span className="label text-ink-muted">Hero style</span>
        <div className="mt-3 space-y-3">
          {[
            {
              value: "lookbook",
              title: "Lookbook",
              note: "One house at a time: its initial behind the words, the plate alongside, and a numbered index of the houses down the side. The index is also the clock.",
            },
            {
              value: "deck",
              title: "Full-bleed deck",
              note: "The original: each slide fills the screen edge to edge, with the caption over it.",
            },
          ].map((option) => (
            <label key={option.value} className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="heroStyle"
                checked={heroStyle === option.value}
                onChange={() => {
                  setHeroStyle(option.value);
                  void save(SETTING_KEYS.heroStyle, option.value);
                }}
                className="mt-0.5 h-4 w-4 accent-[#B08D4F]"
              />
              <span>
                <span className="label">{option.title}</span>
                <span className="mt-1.5 block max-w-xl text-xs leading-relaxed text-ink-muted">
                  {option.note}
                </span>
              </span>
            </label>
          ))}
        </div>

        <label className="mt-5 block">
          <span className="label text-ink-muted">Line above the deck</span>
          <input
            defaultValue={settings[SETTING_KEYS.heroEyebrow] ?? ""}
            placeholder="The Lookbook · Six Houses"
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (value !== (settings[SETTING_KEYS.heroEyebrow] ?? "")) {
                void save(SETTING_KEYS.heroEyebrow, value);
              }
            }}
            className="field-box mt-1.5 !text-xs"
          />
          <span className="mt-1.5 block text-xs text-ink-muted">
            Each slide&rsquo;s own place and index name are set under Hero Banners.
          </span>
        </label>
      </div>

      {/* ── Notice strip ────────────────────────────────────────────────── */}
      <div className="border border-line bg-paper-raised p-5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={stripOn}
            onChange={(e) => {
              setStripOn(e.target.checked);
              void save(SETTING_KEYS.announcementEnabled, e.target.checked ? "1" : "");
            }}
            className="mt-0.5 h-4 w-4 accent-[#B08D4F]"
          />
          <span>
            <span className="label">Show the notice strip</span>
            <span className="mt-1.5 block max-w-xl text-xs leading-relaxed text-ink-muted">
              The scrolling band above the header. Switch it off and it disappears from every
              page — use it for a sale and turn it off when the sale ends.
            </span>
          </span>
        </label>

        <label className="mt-5 block">
          <span className="label text-ink-muted">Notices — one per line</span>
          <textarea
            value={notices}
            onChange={(e) => setNotices(e.target.value)}
            onBlur={() => {
              if (notices !== (settings[SETTING_KEYS.announcementNotices] ?? "")) {
                void save(SETTING_KEYS.announcementNotices, notices);
              }
            }}
            rows={4}
            disabled={!stripOn}
            placeholder={"FLAT 20% OFF ALL SUNGLASSES\nFree lens fitting at every store"}
            className="field-box mt-1.5 resize-y !text-xs disabled:opacity-50"
          />
          <span className="mt-1.5 block text-xs text-ink-muted">
            Leave this empty to keep the four notices the site ships with.
          </span>
        </label>
      </div>

      {/* ── New on the rack ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-4 border border-line bg-paper-raised p-5">
        <label className="block">
          <span className="label text-ink-muted">New on the rack — days</span>
          <NumberField
            value={settings[SETTING_KEYS.newArrivalsDays] ?? "15"}
            decimals={false}
            min={1}
            max={120}
            onCommit={(value) => void save(SETTING_KEYS.newArrivalsDays, value)}
            className="field-box mt-1.5 w-24"
            aria-label="Days a frame stays new"
          />
        </label>
        <p className="flex-1 text-xs leading-relaxed text-ink-muted">
          How long a frame shows on the New on the Rack deck and wears the New badge. At 15, a
          frame added today drops off on day 16. Nothing to clear by hand.
        </p>
      </div>

      {/* ── How the brand tabs on that deck are labelled ─────────────────── */}
      <div className="border border-line bg-paper-raised p-5">
        <span className="label text-ink-muted">New on the Rack — brand tabs</span>
        <div className="mt-3 space-y-3">
          {[
            {
              value: "logo",
              title: "Logo only",
              note: "The house's own logo, which is how a shopper recognises it. A brand with no logo uploaded falls back to its name, so nothing disappears.",
            },
            {
              value: "both",
              title: "Logo and name",
              note: "Both, stacked. Useful while the logos are still going up.",
            },
            { value: "name", title: "Name only", note: "The original — text tabs." },
          ].map((option) => (
            <label key={option.value} className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="newArrivalsTabs"
                checked={tabs === option.value}
                onChange={() => {
                  setTabs(option.value);
                  void save(SETTING_KEYS.newArrivalsTabs, option.value);
                }}
                className="mt-0.5 h-4 w-4 accent-[#B08D4F]"
              />
              <span>
                <span className="label">{option.title}</span>
                <span className="mt-1.5 block max-w-xl text-xs leading-relaxed text-ink-muted">
                  {option.note}
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
          Logos are uploaded per brand under Categories &amp; Brands, and which houses appear on
          this deck is the &ldquo;Arrivals deck&rdquo; tick there.
        </p>
      </div>

      {/* ── The logo row ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-4 border border-line bg-paper-raised p-5">
        <label className="flex w-full cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={logoRow}
            onChange={(e) => {
              setLogoRow(e.target.checked);
              // Empty rather than "0": an unset switch is a deleted row, and
              // this one is off unless the shop says otherwise.
              void save(SETTING_KEYS.logoRowEnabled, e.target.checked ? "1" : "");
            }}
            className="mt-0.5 h-4 w-4 accent-[#B08D4F]"
          />
          <span>
            <span className="label">Show the brand logo row</span>
            <span className="mt-1.5 block max-w-xl text-xs leading-relaxed text-ink-muted">
              A band of brand logos on the homepage, under &ldquo;Eyewear You Must Have&rdquo;.
              Off at the moment.
            </span>
          </span>
        </label>

        <label className="block flex-1">
          <span className="label text-ink-muted">Brand logo row — heading</span>
          <input
            defaultValue={settings[SETTING_KEYS.logoRowHeading] ?? ""}
            placeholder="The Houses We Carry"
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (value !== (settings[SETTING_KEYS.logoRowHeading] ?? "")) {
                void save(SETTING_KEYS.logoRowHeading, value);
              }
            }}
            className="field-box mt-1.5 !text-xs"
          />
        </label>
        <p className="w-full text-xs leading-relaxed text-ink-muted">
          Which houses appear is the &ldquo;Homepage logo row&rdquo; tick against each brand under
          Categories &amp; Brands &mdash; a brand needs a logo uploaded there before it can go in.
          Six fit the band comfortably.
        </p>
      </div>

      {/* ── The designer edit ────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-4 border border-line bg-paper-raised p-5">
        <span className="label w-full text-ink-muted">Designer edit</span>

        <label className="block flex-1">
          <span className="label text-ink-muted">Small line above</span>
          <input
            defaultValue={settings[SETTING_KEYS.designerEditEyebrow] ?? ""}
            placeholder="Designer Houses"
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (value !== (settings[SETTING_KEYS.designerEditEyebrow] ?? "")) {
                void save(SETTING_KEYS.designerEditEyebrow, value);
              }
            }}
            className="field-box mt-1.5 !text-xs"
          />
        </label>

        <label className="block flex-1">
          <span className="label text-ink-muted">Heading</span>
          <input
            defaultValue={settings[SETTING_KEYS.designerEditHeading] ?? ""}
            placeholder="The Designer Edit"
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (value !== (settings[SETTING_KEYS.designerEditHeading] ?? "")) {
                void save(SETTING_KEYS.designerEditHeading, value);
              }
            }}
            className="field-box mt-1.5 !text-xs"
          />
        </label>

        <p className="w-full text-xs leading-relaxed text-ink-muted">
          A card per house &mdash; its logo on its own colour with three of its frames beneath
          &mdash; on the homepage, under For Him / For Her. Which houses appear is the
          &ldquo;Designer edit&rdquo; tick against each brand under Categories &amp; Brands. The
          whole band disappears when none are ticked.
        </p>
      </div>

      {/* ── Category boxes ──────────────────────────────────────────────── */}
      <div className="border border-line bg-paper-raised p-5">
        <span className="label text-ink-muted">Category boxes</span>
        <div className="mt-3 space-y-3">
          {[
            {
              value: "hidden",
              title: "No boxes (a)",
              note: "The homepage goes straight from the arrivals deck to Discover. Your preference, and the default.",
            },
            {
              value: "hover",
              title: "Invisible until hover (b)",
              note: "The photograph is bare until pointed at, then the frame and the name fade in. A phone has no hover, so there they stay visible — otherwise the labels would never show on the screens most people use.",
            },
          ].map((option) => (
            <label key={option.value} className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="categoryBoxes"
                checked={mode === option.value}
                onChange={() => {
                  setMode(option.value);
                  void save(SETTING_KEYS.categoryBoxesMode, option.value);
                }}
                className="mt-0.5 h-4 w-4 accent-[#B08D4F]"
              />
              <span>
                <span className="label">{option.title}</span>
                <span className="mt-1.5 block max-w-xl text-xs leading-relaxed text-ink-muted">
                  {option.note}
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
          Which departments appear is set per category under Categories &amp; Brands — tick
          &ldquo;Homepage box&rdquo; on the ones you want.
        </p>
      </div>

      {/* ── Phone grid ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-4 border border-line bg-paper-raised p-5">
        <label className="block">
          <span className="label text-ink-muted">Products shown on a phone</span>
          <NumberField
            value={settings[SETTING_KEYS.mobileGridCount] ?? "6"}
            decimals={false}
            min={2}
            max={24}
            onCommit={(value) => void save(SETTING_KEYS.mobileGridCount, value)}
            className="field-box mt-1.5 w-24"
            aria-label="Products shown on a phone"
          />
        </label>
        <p className="flex-1 text-xs leading-relaxed text-ink-muted">
          Homepage product sections show this many cards on a phone, with a &ldquo;See
          more&rdquo; button for the rest. Desktop always shows the whole row.
        </p>
      </div>

      {saving && <p className="label text-ink-muted">Saving…</p>}
    </div>
  );
}
