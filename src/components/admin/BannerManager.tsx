"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Upload, Trash2, Plus, ChevronUp, ChevronDown, Eye, EyeOff, Film, Image as ImageIcon } from "lucide-react";
import { NumberField } from "@/components/admin/NumberField";

type Banner = {
  id: string;
  mediaUrl: string;
  mediaUrlMobile: string | null;
  mediaType: "IMAGE" | "VIDEO";
  posterUrl: string | null;
  eyebrow: string | null;
  kicker: string | null;
  heading: string | null;
  indexLabel: string | null;
  subheading: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  href: string | null;
  align: "LEFT" | "CENTRE" | "RIGHT";
  overlay: number;
  focusY: number;
  artworkOnly: boolean;
  durationMs: number;
  sortOrder: number;
  isActive: boolean;
};

/** The new-slide draft. Typed rather than inferred so `mediaType` and `align`
 *  stay the full unions — `as const` would pin them to their initial value. */
type Draft = {
  mediaUrl: string;
  mediaUrlMobile: string;
  mediaType: Banner["mediaType"];
  posterUrl: string;
  eyebrow: string;
  kicker: string;
  heading: string;
  indexLabel: string;
  subheading: string;
  ctaLabel: string;
  ctaHref: string;
  href: string;
  align: Banner["align"];
  overlay: number;
  focusY: number;
  artworkOnly: boolean;
  durationMs: number;
};

const BLANK: Draft = {
  mediaUrl: "",
  mediaUrlMobile: "",
  mediaType: "IMAGE",
  posterUrl: "",
  eyebrow: "",
  kicker: "",
  heading: "",
  indexLabel: "",
  subheading: "",
  ctaLabel: "",
  ctaHref: "",
  href: "",
  align: "LEFT",
  overlay: 35,
  focusY: 40,
  artworkOnly: false,
  durationMs: 5000,
};

export function BannerManager({ initial }: { initial: Banner[] }) {
  const router = useRouter();
  const [banners, setBanners] = useState(initial);
  const [adding, setAdding] = useState(initial.length === 0);

  // Sends one file to the image store and hands back its URL. The same
  // endpoint the new-slide form uses; lifted up here because an existing
  // slide needs it too, to take a phone crop after the fact.
  const uploadFile = async (files: FileList | null): Promise<string | null> => {
    const file = files?.[0];
    if (!file) return null;

    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      toast.error(data.error ?? "Upload failed.");
      return null;
    }
    return data.url as string;
  };

  const patch = async (id: string, data: Partial<Banner>) => {
    // Applied locally first so toggles and reordering feel instant; the server
    // is the authority and a failure re-reads from it.
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, ...data } : b)));

    const res = await fetch(`/api/admin/banners/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error("Could not save that change.");
      router.refresh();
    }
  };

  /** Swap a slide with its neighbour, persisting both new positions. */
  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;

    const reordered = [...banners];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const renumbered = reordered.map((b, i) => ({ ...b, sortOrder: i + 1 }));
    setBanners(renumbered);

    await Promise.all(
      [renumbered[index], renumbered[target]].map((b) =>
        fetch(`/api/admin/banners/${b.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: b.sortOrder }),
        })
      )
    );
    router.refresh();
  };

  const remove = async (banner: Banner) => {
    if (!window.confirm(`Delete this slide${banner.heading ? ` (“${banner.heading}”)` : ""}?`)) return;

    setBanners((prev) => prev.filter((b) => b.id !== banner.id));
    await fetch(`/api/admin/banners/${banner.id}`, { method: "DELETE" });
    toast.success("Slide deleted");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {banners.length > 0 && (
        <ul className="space-y-4">
          {banners.map((banner, i) => (
            <li
              key={banner.id}
              className={`border bg-paper-raised ${
                banner.isActive ? "border-line" : "border-dashed border-line opacity-60"
              }`}
            >
              <div className="flex flex-col gap-5 p-5 sm:flex-row">
                {/* Preview */}
                <div className="relative h-28 w-full shrink-0 overflow-hidden bg-paper-sunk sm:w-48">
                  {banner.mediaType === "VIDEO" ? (
                    <video
                      src={banner.mediaUrl}
                      poster={banner.posterUrl ?? undefined}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={banner.mediaUrl} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="label absolute left-2 top-2 flex items-center gap-1.5 bg-ink/80 px-2 py-1 text-[0.5rem] text-paper">
                    {banner.mediaType === "VIDEO" ? (
                      <Film className="h-2.5 w-2.5" strokeWidth={2} />
                    ) : (
                      <ImageIcon className="h-2.5 w-2.5" strokeWidth={2} />
                    )}
                    {i + 1}
                  </span>
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-snug">
                    {/* A slide whose words are baked into the artwork has no
                        heading of its own, so the name in the contents rail
                        stands in — otherwise a whole deck of them reads as
                        "Untitled slide" five times over. */}
                    {banner.heading || banner.indexLabel || (
                      <span className="text-ink-muted">Untitled slide</span>
                    )}
                  </p>
                  {banner.eyebrow && <p className="label mt-1 text-brass">{banner.eyebrow}</p>}
                  {banner.subheading && (
                    <p className="mt-2 line-clamp-2 text-xs text-ink-muted">{banner.subheading}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-end gap-5">
                    <label className="block">
                      <span className="label text-[0.55rem] text-ink-muted">Seconds</span>
                      <NumberField
                        value={String(banner.durationMs / 1000)}
                        min={1}
                        max={30}
                        onCommit={(val) => {
                          const ms = Math.round(Number(val) * 1000);
                          if (ms >= 1000 && ms <= 30000 && ms !== banner.durationMs) {
                            void patch(banner.id, { durationMs: ms });
                          }
                        }}
                        className="field-box mt-1 w-20"
                      />
                    </label>

                    <label className="block">
                      <span className="label text-[0.55rem] text-ink-muted">Overlay %</span>
                      <NumberField
                        value={String(banner.overlay)}
                        decimals={false}
                        min={0}
                        max={80}
                        onCommit={(val) => {
                          const n = Number(val);
                          if (Number.isFinite(n) && n !== banner.overlay) {
                            void patch(banner.id, { overlay: n });
                          }
                        }}
                        className="field-box mt-1 w-20"
                      />
                    </label>

                    <label className="block">
                      <span className="label text-[0.55rem] text-ink-muted">Align</span>
                      <select
                        value={banner.align}
                        onChange={(e) =>
                          void patch(banner.id, { align: e.target.value as Banner["align"] })
                        }
                        className="field-box mt-1 w-28"
                      >
                        <option value="LEFT">Left</option>
                        <option value="CENTRE">Centre</option>
                        <option value="RIGHT">Right</option>
                      </select>
                    </label>

                    {/* Where the banner leads. On the row rather than only on
                        the new-slide form: every slide on the homepage was
                        added before this field existed, and none of them
                        should have to be deleted and built again to get a
                        link. Saved when the field is left, not on every
                        keystroke. */}
                    <label className="block min-w-[16rem] flex-1">
                      <span className="label text-[0.55rem] text-ink-muted">
                        Where this banner goes when clicked
                      </span>
                      <input
                        type="text"
                        defaultValue={banner.href ?? ""}
                        placeholder="/shop?brand=gucci — empty means not clickable"
                        onBlur={(e) => {
                          const value = e.target.value.trim();
                          if (value !== (banner.href ?? "")) {
                            void patch(banner.id, { href: value || null });
                          }
                        }}
                        className="field-box mt-1 !text-xs"
                      />
                    </label>
                  </div>

                  {/* The two settings that decide how the picture is shown.
                      On the row rather than only on the new-slide form,
                      because a slide added before the shop had a phone crop
                      should not have to be deleted and built again. */}
                  {banner.mediaType === "IMAGE" && (
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4">
                      <label className="label flex cursor-pointer items-center gap-2 text-[0.55rem] text-ink-muted transition-colors hover:text-brass">
                        <Upload className="h-3 w-3" strokeWidth={1.5} />
                        {banner.mediaUrlMobile ? "Replace phone crop" : "Add a phone crop"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={async (e) => {
                            const url = await uploadFile(e.target.files);
                            e.target.value = "";
                            if (url) {
                              await patch(banner.id, { mediaUrlMobile: url });
                              toast.success("Phone crop saved");
                            }
                          }}
                          className="sr-only"
                        />
                      </label>

                      {banner.mediaUrlMobile && (
                        <button
                          type="button"
                          onClick={() => void patch(banner.id, { mediaUrlMobile: null })}
                          className="label text-[0.55rem] text-ink-muted underline underline-offset-4 transition-colors hover:text-clay"
                        >
                          Use the wide image everywhere
                        </button>
                      )}

                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={banner.artworkOnly}
                          onChange={(e) =>
                            void patch(banner.id, { artworkOnly: e.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-[#2A1F17]"
                        />
                        <span className="label text-[0.55rem] text-ink-muted">
                          Artwork carries its own words
                        </span>
                      </label>

                      {/* Only an artwork slide is ever shown whole-and-then-
                          cropped; a photographic slide is cropped to the
                          screen regardless and has nothing to protect. */}
                      {banner.artworkOnly && (
                        <label className="block">
                          <span
                            className="label text-[0.55rem] text-ink-muted"
                            title="0 holds the top of the picture, 100 the bottom."
                          >
                            Keep in view %
                          </span>
                          <NumberField
                            value={String(banner.focusY)}
                            decimals={false}
                            min={0}
                            max={100}
                            onCommit={(val) => {
                              const n = Number(val);
                              if (Number.isFinite(n) && n !== banner.focusY) {
                                void patch(banner.id, { focusY: n });
                              }
                            }}
                            className="field-box mt-1 w-20"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-start gap-1 sm:flex-col">
                  <button
                    type="button"
                    onClick={() => void patch(banner.id, { isActive: !banner.isActive })}
                    title={banner.isActive ? "Hide from the homepage" : "Show on the homepage"}
                    className="p-2 text-ink-muted transition-colors hover:text-brass"
                  >
                    {banner.isActive ? (
                      <Eye className="h-4 w-4" strokeWidth={1.5} />
                    ) : (
                      <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void move(i, -1)}
                    disabled={i === 0}
                    title="Move earlier"
                    className="p-2 text-ink-muted transition-colors hover:text-ink disabled:opacity-25"
                  >
                    <ChevronUp className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void move(i, 1)}
                    disabled={i === banners.length - 1}
                    title="Move later"
                    className="p-2 text-ink-muted transition-colors hover:text-ink disabled:opacity-25"
                  >
                    <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(banner)}
                    title="Delete slide"
                    className="p-2 text-ink-muted transition-colors hover:text-clay"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <NewBanner
          onCancel={() => setAdding(false)}
          onCreated={(banner) => {
            setBanners((prev) => [...prev, banner]);
            setAdding(false);
            router.refresh();
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="label flex w-full items-center justify-center gap-2.5 border border-dashed border-line py-8 text-ink-muted transition-colors hover:border-brass hover:text-brass"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Add a Slide
        </button>
      )}
    </div>
  );
}

function NewBanner({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (banner: Banner) => void;
}) {
  const [v, setV] = useState(BLANK);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const upload = async (
    files: FileList | null,
    slot: "mediaUrl" | "mediaUrlMobile" | "posterUrl"
  ) => {
    const file = files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    const body = new FormData();
    body.append("file", file);

    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    setUploading(false);

    if (!res.ok) {
      setError(data.error ?? "Upload failed.");
      return;
    }

    if (slot === "mediaUrl") {
      // The media type follows what was actually uploaded, so a video can
      // never be left mislabelled as an image and rendered in an <img>.
      setV((prev) => ({
        ...prev,
        mediaUrl: data.url,
        mediaType: file.type.startsWith("video/") ? "VIDEO" : "IMAGE",
      }));
    } else if (slot === "mediaUrlMobile") {
      set("mediaUrlMobile", data.url);
    } else {
      set("posterUrl", data.url);
    }
  };

  const save = async () => {
    if (!v.mediaUrl) {
      setError("Upload an image or video first.");
      return;
    }
    setSaving(true);
    setError(null);

    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...v,
        posterUrl: v.posterUrl || null,
        mediaUrlMobile: v.mediaUrlMobile || null,
        eyebrow: v.eyebrow || null,
        kicker: v.kicker || null,
        indexLabel: v.indexLabel || null,
        heading: v.heading || null,
        subheading: v.subheading || null,
        ctaLabel: v.ctaLabel || null,
        ctaHref: v.ctaHref || null,
        href: v.href || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not save the slide.");
      return;
    }
    toast.success("Slide added");
    onCreated(data.banner);
  };

  return (
    <section className="border border-line bg-paper-raised p-6 lg:p-7">
      <h2 className="label-lg">New Slide</h2>
      <hr className="rule-deco mt-4 mb-6" />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Media */}
        <div>
          <div className="relative aspect-[16/10] overflow-hidden border border-line bg-paper-sunk">
            {v.mediaUrl ? (
              v.mediaType === "VIDEO" ? (
                <video src={v.mediaUrl} muted loop autoPlay playsInline className="h-full w-full object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.mediaUrl} alt="" className="h-full w-full object-cover" />
              )
            ) : (
              <span className="label absolute inset-0 flex items-center justify-center text-ink-muted">
                No media
              </span>
            )}
          </div>

          <label className="label mt-3 flex cursor-pointer items-center justify-center gap-2.5 border border-dashed border-line py-4 text-ink-muted transition-colors hover:border-brass hover:text-brass">
            <Upload className="h-4 w-4" strokeWidth={1.5} />
            {uploading ? "Uploading…" : v.mediaUrl ? "Replace" : "Upload image or video"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
              onChange={(e) => void upload(e.target.files, "mediaUrl")}
              className="sr-only"
            />
          </label>
          <p className="mt-2 text-[11px] leading-tight text-ink-muted">
            Images up to 5 MB, video up to 64 MB. Landscape, at least 1920px wide.
          </p>

          {v.mediaType === "IMAGE" && (
            <>
              <label className="label mt-3 flex cursor-pointer items-center justify-center gap-2.5 border border-dashed border-line py-3 text-ink-muted transition-colors hover:border-brass hover:text-brass">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                {v.mediaUrlMobile ? "Phone crop set — replace" : "Phone crop (optional)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => void upload(e.target.files, "mediaUrlMobile")}
                  className="sr-only"
                />
              </label>
              <p className="mt-2 text-[11px] leading-tight text-ink-muted">
                Portrait, 1080&times;1920. The same banner laid out for a phone, with the wording
                moved. Leave it empty and the wide image is used at every width.
              </p>

              <label className="mt-4 flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={v.artworkOnly}
                  onChange={(e) => set("artworkOnly", e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#2A1F17]"
                />
                <span className="min-w-0">
                  <span className="label block">Artwork carries its own words</span>
                  <span className="mt-1 block text-[11px] leading-tight text-ink-muted">
                    For a finished banner from a house. The shop adds no caption, no veil and no
                    watermark initial, and shows the picture whole rather than cropping it to the
                    screen. Fill in the link below to make the banner clickable.
                  </span>
                </span>
              </label>

              {v.artworkOnly && (
                <label className="mt-4 block">
                  <span className="label text-ink-muted">Keep in view — {v.focusY}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={v.focusY}
                    onChange={(e) => set("focusY", Number(e.target.value))}
                    className="mt-2 w-full accent-[#2A1F17]"
                  />
                  <span className="mt-2 block text-[11px] leading-tight text-ink-muted">
                    The banner is cropped to fill the screen. This is the part held in view:
                    0 keeps the top of the picture, 100 the bottom. Set it to wherever the
                    wording sits.
                  </span>
                </label>
              )}
            </>
          )}

          {v.mediaType === "VIDEO" && (
            <label className="label mt-3 flex cursor-pointer items-center justify-center gap-2.5 border border-dashed border-line py-3 text-ink-muted transition-colors hover:border-brass hover:text-brass">
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              {v.posterUrl ? "Poster set — replace" : "Poster image (recommended)"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => void upload(e.target.files, "posterUrl")}
                className="sr-only"
              />
            </label>
          )}
        </div>

        {/* Caption */}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Eyebrow" value={v.eyebrow} onChange={(x) => set("eyebrow", x)} placeholder="Est. 1974 · New Delhi" />
          <Field label="Heading" value={v.heading} onChange={(x) => set("heading", x)} placeholder="See, and be seen." />
          {/* Lookbook only. The city sits above the name, and the short label
              is what fits the numbered index down the side. */}
          <Field label="Place (lookbook)" value={v.kicker} onChange={(x) => set("kicker", x)} placeholder="Berlin" />
          <Field label="Index name (lookbook)" value={v.indexLabel} onChange={(x) => set("indexLabel", x)} placeholder="Kuboraum" />
          <div className="sm:col-span-2">
            <label className="label block text-ink-muted">Subheading</label>
            <textarea
              value={v.subheading}
              onChange={(e) => set("subheading", e.target.value)}
              rows={2}
              className="field-box mt-1.5 resize-none"
            />
          </div>
          <Field label="Button label" value={v.ctaLabel} onChange={(x) => set("ctaLabel", x)} placeholder="Shop All Eyewear" />
          <Field label="Button link" value={v.ctaHref} onChange={(x) => set("ctaHref", x)} placeholder="/shop" />

          {/* Separate from the button's link on purpose. A slide carrying a
              house's own artwork has no button, and this is the only way to
              make it lead anywhere. Left empty the slide is simply not
              clickable, which is right for an announcement. */}
          <div className="sm:col-span-2">
            <Field
              label="Where the whole banner goes when clicked"
              value={v.href}
              onChange={(x) => set("href", x)}
              placeholder="/shop?brand=gucci — leave empty and the banner is not clickable"
            />
          </div>

          <label className="block">
            <span className="label text-ink-muted">Seconds on screen</span>
            <NumberField
              value={String(v.durationMs / 1000)}
              min={1}
              max={30}
              onChange={(val) => set("durationMs", Math.round(Number(val || 0) * 1000))}
              className="field-box mt-1.5"
            />
          </label>

          <label className="block">
            <span className="label text-ink-muted">Text alignment</span>
            <select
              value={v.align}
              onChange={(e) => set("align", e.target.value as Draft["align"])}
              className="field-box mt-1.5"
            >
              <option value="LEFT">Left</option>
              <option value="CENTRE">Centre</option>
              <option value="RIGHT">Right</option>
            </select>
          </label>

          <label className="block sm:col-span-2">
            <span className="label text-ink-muted">Darken media — {v.overlay}%</span>
            <input
              type="range"
              min="0"
              max="80"
              step="5"
              value={v.overlay}
              onChange={(e) => set("overlay", Number(e.target.value))}
              className="mt-2.5 w-full accent-[#B08D4F]"
            />
            <span className="mt-1.5 block text-[11px] text-ink-muted">
              Raise it until the caption reads clearly against the photo.
            </span>
          </label>
        </div>
      </div>

      {error && (
        <p className="mt-5 border border-clay/40 bg-clay/5 px-4 py-3 text-sm text-clay">{error}</p>
      )}

      <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || uploading}
          className="btn-ink label px-9 py-3.5"
        >
          {saving ? "Saving…" : "Add Slide"}
        </button>
        <button type="button" onClick={onCancel} className="btn-outline label px-9 py-3.5">
          Cancel
        </button>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label text-ink-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="field-box mt-1.5"
      />
    </label>
  );
}
