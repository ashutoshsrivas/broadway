"use client";

import { useState } from "react";
import { brandTheme } from "@/lib/brand-theme";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Upload, Plus, Trash2, X } from "lucide-react";

/**
 * A short palette of house colours.
 *
 * Not an attempt at every brand's exact book colour — it is the handful of
 * grounds that actually suit a logo wall, so the common case is one click
 * and anything else is typed as a hex below.
 */
const BRAND_SWATCHES = [
  { name: "Crimson", hex: "#8B1D24" },
  { name: "Forest", hex: "#1F3A2E" },
  { name: "Ink", hex: "#2A1F17" },
  { name: "Charcoal", hex: "#2A2A33" },
  { name: "Navy", hex: "#1B2A4A" },
  { name: "Brass", hex: "#B08D4F" },
  { name: "Clay", hex: "#9C4A2F" },
  { name: "Olive", hex: "#4A4A2E" },
  { name: "Plum", hex: "#3E2436" },
  { name: "Stone", hex: "#6F6A61" },
] as const;

/**
 * Canvases. Almost every eyewear house's own website is one of these five —
 * near-black, white, or a warm off-white — so the shop should be picking from
 * a shelf rather than hunting in a colour wheel.
 */
const CANVAS_SWATCHES = [
  { name: "Black", hex: "#141414" },
  { name: "Charcoal", hex: "#2A2A33" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Off-white", hex: "#F2EFEA" },
  { name: "Sand", hex: "#E7DFD3" },
] as const;

export type BrandRow = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  tileUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  isFeatured: boolean;
  showInNewArrivals: boolean;
  showInBrandStrip: boolean;
  isStoreExclusive: boolean;
  isListed: boolean;
  accentHex: string | null;
  surfaceHex: string | null;
  showInLogoRow: boolean;
  showInDesignerEdit: boolean;
  showInMenuTop: boolean;
  showInMenuLuxury: boolean;
  posterHasLogo: boolean;
  isPremium: boolean;
  story: string | null;
  storyImageUrl: string | null;
  productCount: number;
};

/**
 * Brands, with the image each one shows in the strip and the three shelves it
 * can appear on. Edits save on the spot — there is no form to submit, because
 * the whole job here is flipping a few switches and dropping in a logo.
 */
export function BrandManager({ initial }: { initial: BrandRow[] }) {
  const router = useRouter();
  const [brands, setBrands] = useState(initial);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  const patch = async (id: string, data: Partial<BrandRow>) => {
    setBrands((prev) => prev.map((b) => (b.id === id ? { ...b, ...data } : b)));
    const res = await fetch(`/api/admin/brands/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error("Could not save that change.");
      router.refresh();
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setAdding(true);
    const res = await fetch("/api/admin/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setAdding(false);

    if (!res.ok) {
      toast.error(data.error ?? "Could not add the brand.");
      return;
    }
    setBrands((prev) => [
      ...prev,
      {
        ...data.brand,
        showInBrandStrip: false,
        showInNewArrivals: false,
        accentHex: null,
        surfaceHex: null,
        showInLogoRow: false,
        showInDesignerEdit: false,
        showInMenuTop: false,
        showInMenuLuxury: false,
        posterHasLogo: false,
        isPremium: false,
        story: null,
        storyImageUrl: null,
        productCount: 0,
      },
    ]);
    setName("");
    toast.success(`${data.brand.name} added`);
    router.refresh();
  };

  const remove = async (brand: BrandRow) => {
    if (brand.productCount > 0) {
      toast.error(`${brand.productCount} product(s) still use ${brand.name}.`);
      return;
    }
    if (!window.confirm(`Delete ${brand.name}?`)) return;

    const res = await fetch(`/api/admin/brands/${brand.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Could not delete the brand.");
      return;
    }
    setBrands((prev) => prev.filter((b) => b.id !== brand.id));
    toast.success("Brand deleted");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {brands.map((brand) => (
          <li key={brand.id} className="border border-line bg-paper-raised p-5">
            <div className="flex items-start gap-4">
              <BrandImage
                label="Logo"
                url={brand.logoUrl}
                hint="Transparent PNG"
                onChange={(logoUrl) => void patch(brand.id, { logoUrl })}
              />

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg">{brand.name}</p>
                <p className="mt-0.5 truncate text-xs text-ink-muted">
                  {brand.slug} · {brand.productCount} product
                  {brand.productCount === 1 ? "" : "s"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void remove(brand)}
                title="Delete brand"
                className="-mr-1 p-1.5 text-ink-muted transition-colors hover:text-clay"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="mt-4 flex gap-3 border-t border-line pt-4">
              <BrandImage
                label="Strip photo"
                url={brand.tileUrl}
                hint="Also the story photo"
                onChange={(tileUrl) => void patch(brand.id, { tileUrl })}
              />
              <BrandImage
                label="Page banner"
                url={brand.bannerUrl}
                hint="Blank shows the logo"
                onChange={(bannerUrl) => void patch(brand.id, { bannerUrl })}
              />
            </div>

            <label className="mt-4 block">
              <span className="label text-[0.55rem] text-ink-muted">About the house</span>
              <textarea
                defaultValue={brand.description ?? ""}
                onBlur={(e) => {
                  const description = e.target.value.trim();
                  if (description !== (brand.description ?? "")) {
                    void patch(brand.id, { description: description || null });
                  }
                }}
                rows={3}
                placeholder="Shown under the banner on the brand page."
                className="field-box mt-1 resize-none !text-xs"
              />
            </label>

            {/* The house colour. It themes the whole brand page — the cover,
                the rules, the buttons — so it is worth getting right. */}
            <div className="mt-4 border-t border-line pt-4">
              <div className="flex items-start justify-between gap-3">
                <span>
                  <span className="label text-ink-muted">Brand colour</span>
                  <span className="mt-1 block text-[0.65rem] leading-relaxed text-ink-muted">
                    Themes this house&rsquo;s page
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brand.accentHex ?? "#1F3A2E"}
                    onChange={(e) => void patch(brand.id, { accentHex: e.target.value })}
                    aria-label={`${brand.name} brand colour`}
                    className="h-9 w-12 cursor-pointer border border-line bg-paper p-0.5"
                  />
                  {brand.accentHex && (
                    <button
                      type="button"
                      onClick={() => void patch(brand.id, { accentHex: null })}
                      title="Clear the colour"
                      className="p-1.5 text-ink-muted transition-colors hover:text-clay"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  )}
                </span>
              </div>

              {/* Swatches for the houses whose colour everyone already knows,
                  so the common case is one click rather than hunting for a
                  hex in a colour wheel. */}
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {BRAND_SWATCHES.map((swatch) => {
                  const chosen =
                    brand.accentHex?.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <li key={swatch.hex}>
                      <button
                        type="button"
                        onClick={() => void patch(brand.id, { accentHex: swatch.hex })}
                        title={`${swatch.name} · ${swatch.hex}`}
                        aria-label={swatch.name}
                        className={`h-6 w-6 border transition-transform hover:scale-110 ${
                          chosen ? "border-ink ring-1 ring-ink ring-offset-1" : "border-line"
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </li>
                  );
                })}
              </ul>

              {/* The hex itself, typed or pasted — a brand book gives you a
                  hex, not a point on a colour wheel. */}
              <input
                defaultValue={brand.accentHex ?? ""}
                key={brand.accentHex ?? "blank"}
                onBlur={(e) => {
                  const value = e.target.value.trim();
                  if (value === (brand.accentHex ?? "")) return;
                  if (!value) return void patch(brand.id, { accentHex: null });
                  if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) {
                    toast.error("Use a hex colour like #8B1D24");
                    return;
                  }
                  void patch(brand.id, { accentHex: value });
                }}
                placeholder="#8B1D24"
                className="field-box mt-2.5 !text-xs"
              />

              {/* The canvas. The brand colour alone gets you an accent; this
                  is what actually makes the page read as the house, because
                  most of them are black or white and we are cream. There is
                  no text-colour field on purpose — it is worked out from
                  this one, so the pair can never come out unreadable. */}
              <div className="mt-5 border-t border-line pt-4">
                <div className="flex items-start justify-between gap-3">
                  <span>
                    <span className="label text-ink-muted">Page colour</span>
                    <span className="mt-1 block text-[0.65rem] leading-relaxed text-ink-muted">
                      The background of this house&rsquo;s page. Blank leaves it on our cream.
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <input
                      type="color"
                      value={brand.surfaceHex ?? "#141414"}
                      onChange={(e) => void patch(brand.id, { surfaceHex: e.target.value })}
                      aria-label={`${brand.name} page colour`}
                      className="h-9 w-12 cursor-pointer border border-line bg-paper p-0.5"
                    />
                    {brand.surfaceHex && (
                      <button
                        type="button"
                        onClick={() => void patch(brand.id, { surfaceHex: null })}
                        title="Clear the page colour"
                        className="p-1.5 text-ink-muted transition-colors hover:text-clay"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </span>
                </div>

                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {CANVAS_SWATCHES.map((swatch) => {
                    const chosen =
                      brand.surfaceHex?.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <li key={swatch.hex}>
                        <button
                          type="button"
                          onClick={() => void patch(brand.id, { surfaceHex: swatch.hex })}
                          title={`${swatch.name} · ${swatch.hex}`}
                          aria-label={swatch.name}
                          className={`h-6 w-6 border transition-transform hover:scale-110 ${
                            chosen ? "border-ink ring-1 ring-ink ring-offset-1" : "border-line"
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </li>
                    );
                  })}
                </ul>

                <input
                  defaultValue={brand.surfaceHex ?? ""}
                  key={brand.surfaceHex ?? "blank-surface"}
                  onBlur={(e) => {
                    const value = e.target.value.trim();
                    if (value === (brand.surfaceHex ?? "")) return;
                    if (!value) return void patch(brand.id, { surfaceHex: null });
                    if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) {
                      toast.error("Use a hex colour like #141414");
                      return;
                    }
                    void patch(brand.id, { surfaceHex: value });
                  }}
                  placeholder="#141414"
                  className="field-box mt-2.5 !text-xs"
                />

                <BrandColourPreview
                  name={brand.name}
                  accentHex={brand.accentHex}
                  surfaceHex={brand.surfaceHex}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-line pt-4">
              <Toggle
                label="List in Shop by Brand"
                hint="Off keeps the house and its frames, just unlisted"
                checked={brand.isListed}
                onChange={(v) => void patch(brand.id, { isListed: v })}
              />
              <Toggle
                label="Brand strip"
                hint={!brand.tileUrl && !brand.storyImageUrl ? "Needs a photo" : undefined}
                checked={brand.showInBrandStrip}
                disabled={!brand.tileUrl && !brand.storyImageUrl}
                onChange={(v) => void patch(brand.id, { showInBrandStrip: v })}
              />
              <Toggle
                label="Arrivals deck"
                checked={brand.showInNewArrivals}
                onChange={(v) => void patch(brand.id, { showInNewArrivals: v })}
              />
              <Toggle
                label="Preview only (whole house)"
                hint="Priced but not sold — WhatsApp enquiry instead"
                checked={brand.isStoreExclusive}
                onChange={(v) => void patch(brand.id, { isStoreExclusive: v })}
              />
              <Toggle
                label="Featured roll-call"
                checked={brand.isFeatured}
                onChange={(v) => void patch(brand.id, { isFeatured: v })}
              />
              <Toggle
                label="Homepage logo row"
                hint={!brand.logoUrl ? "Needs a logo" : "Six, under Must-Have"}
                checked={brand.showInLogoRow}
                disabled={!brand.logoUrl}
                onChange={(v) => void patch(brand.id, { showInLogoRow: v })}
              />
              <Toggle
                label="Designer edit"
                hint="Homepage, under For Him / For Her"
                checked={brand.showInDesignerEdit}
                onChange={(v) => void patch(brand.id, { showInDesignerEdit: v })}
              />
              <Toggle
                label="Menu · top brands"
                hint="Six to eight"
                checked={brand.showInMenuTop}
                onChange={(v) => void patch(brand.id, { showInMenuTop: v })}
              />
              <Toggle
                label="Menu · exclusive luxury"
                hint="Three or four"
                checked={brand.showInMenuLuxury}
                onChange={(v) => void patch(brand.id, { showInMenuLuxury: v })}
              />
              <Toggle
                label="Poster already has the logo"
                hint="Don't print ours over it"
                checked={brand.posterHasLogo}
                onChange={(v) => void patch(brand.id, { posterHasLogo: v })}
              />
              <Toggle
                label="Premium house"
                hint="Adds the long story section"
                checked={brand.isPremium}
                onChange={(v) => void patch(brand.id, { isPremium: v })}
              />
            </div>

            {/* The story and its photograph. These used to be hidden unless
                "Premium house" was ticked, which left a trap: the brand page
                shows the long read for every house and tells the shop to come
                here and write it, and for most houses the box to write it in
                was not on the screen. That toggle still decides how a house is
                promoted; it no longer decides whether anyone can type. */}
            <div className="mt-4 space-y-3 border-t border-line pt-4">
              <label className="block">
                <span className="label text-ink-muted">The house&rsquo;s story</span>
                <textarea
                  defaultValue={brand.story ?? ""}
                  onBlur={(e) => {
                    const story = e.target.value.trim();
                    if (story !== (brand.story ?? "")) {
                      void patch(brand.id, { story: story || null });
                    }
                  }}
                  rows={5}
                  placeholder="The long read. Blank lines start a new paragraph. Until this is filled in the page shows a labelled placeholder."
                  className="field-box mt-1 resize-y !text-xs"
                />
              </label>
              <BrandImage
                label="Story photo"
                url={brand.storyImageUrl}
                hint={brand.tileUrl ? "Blank uses the strip photo" : "Portrait works best"}
                onChange={(storyImageUrl) => void patch(brand.id, { storyImageUrl })}
              />
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={create} className="flex flex-wrap items-end gap-3 border-t border-line pt-5">
        <label className="block">
          <span className="label text-ink-muted">New brand</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ray-Ban"
            className="field-box mt-1.5 w-56"
          />
        </label>
        <button
          type="submit"
          disabled={adding || !name.trim()}
          className="btn-ink label flex items-center gap-2 px-7 py-3"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          {adding ? "Adding…" : "Add Brand"}
        </button>
      </form>
    </div>
  );
}

function BrandImage({
  label,
  url,
  hint,
  onChange,
}: {
  label: string;
  url: string | null;
  hint?: string;
  onChange: (url: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);

  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;

    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      toast.error(data.error ?? "Upload failed.");
      return;
    }
    onChange(data.url);
  };

  return (
    <div className="relative">
      <span className="label mb-1 block text-[0.5rem] text-ink-muted">{label}</span>
      <label
        title={hint ? `${label} — ${hint}` : label}
        className="relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden border border-dashed border-line bg-paper transition-colors hover:border-brass"
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-contain p-1.5" />
        ) : (
          <Upload className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(e) => void upload(e.target.files)}
          className="sr-only"
        />
      </label>

      {busy && (
        <span className="label absolute bottom-0 left-0 flex h-16 w-16 items-center justify-center bg-paper/85 text-[0.5rem] text-brass">
          …
        </span>
      )}

      {url && !busy && (
        <button
          type="button"
          onClick={() => onChange(null)}
          title="Remove image"
          className="absolute -right-1.5 top-4 flex h-5 w-5 items-center justify-center rounded-full border border-line bg-paper text-ink-muted transition-colors hover:text-clay"
        >
          <X className="h-2.5 w-2.5" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label
      className={`label flex items-center justify-between gap-3 ${
        disabled ? "cursor-not-allowed text-ink-muted/50" : "cursor-pointer text-ink-soft"
      }`}
    >
      <span>
        {label}
        {hint && <span className="ml-2 text-[0.55rem] text-clay">{hint}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-[#B08D4F]"
      />
    </label>
  );
}

/**
 * What the two colours actually look like together.
 *
 * Driven by the same `brandTheme` the storefront uses, so this is the real
 * answer rather than a drawing of it — including the case where the house's
 * accent is too close to its own canvas to be legible and the storefront
 * quietly substitutes the text colour. Seeing that happen here is the point:
 * otherwise the shop picks black-on-black, saves it, and never looks again.
 */
function BrandColourPreview({
  name,
  accentHex,
  surfaceHex,
}: {
  name: string;
  accentHex: string | null;
  surfaceHex: string | null;
}) {
  if (!accentHex && !surfaceHex) return null;

  const theme = brandTheme({ accentHex, surfaceHex });

  return (
    <div className="mt-3">
      <span className="label text-[0.55rem] text-ink-muted">How the page will read</span>
      <div
        style={theme.style}
        className="mt-1.5 border border-line bg-[var(--brand-surface)] px-4 py-3.5"
      >
        <p className="label text-[0.5rem] text-[var(--brand)]">The House</p>
        <p className="mt-1 text-sm text-[var(--brand-ink)]">{name}</p>
        <p className="mt-1 text-[0.65rem] leading-relaxed text-[var(--brand-ink-soft)]">
          Heavy acetate, decided shapes, and the plaque where the room can see it.
        </p>
        <span className="label mt-2.5 inline-block bg-[var(--brand)] px-4 py-1.5 text-[0.5rem] text-[var(--brand-surface)]">
          Ask about {name}
        </span>
      </div>
    </div>
  );
}
