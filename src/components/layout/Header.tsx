"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Search, User, Menu, X, ChevronRight, ChevronDown } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { LogoLockup } from "@/components/Logo";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { BagButton } from "@/components/store/BagButton";
import { SantaHat } from "@/components/store/SantaHat";

import type { MenuBrand, MenuColumn, MenuItem, MenuPanel } from "@/lib/menu";
import { T } from "@/components/edit/T";

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

// Gender is stored as the shop writes it — "Men", not "MEN" — so the links
// carry the same casing the filters match on.
const AUDIENCES = [
  { label: "Men", href: "/shop?gender=Men" },
  { label: "Women", href: "/shop?gender=Women" },
  { label: "Kids", href: "/shop?gender=Kids" },
];

export function Header({
  navLinks,
  festiveEggs = false,
}: {
  navLinks: MenuItem[];
  /** The festive trim is up and the small surprises are switched on. */
  festiveEggs?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerRoute, setDrawerRoute] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // Which department's panel is dropped, on desktop and in the drawer. One at
  // a time: two open mega-panels would overlap each other.
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [openDrawerPanel, setOpenDrawerPanel] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);


  // Publish the chrome's real measurements so the hero can pull itself up by
  // exactly the right amount. Measured rather than guessed: the header
  // changes height on scroll and the marquee can be switched off entirely.
  useEffect(() => {
    const marquee = document.querySelector<HTMLElement>('[aria-label="Store notices"]');

    const publish = () => {
      const root = document.documentElement;
      const height = headerRef.current?.offsetHeight ?? 0;
      root.style.setProperty("--header-h", `${height}px`);

      // The height the header has *at rest*, which is what a section sitting
      // beneath it has to reserve. Recorded only while the page is at the
      // top, because the header tightens once you scroll — a reserved band
      // that shrank with it would pull the page up under the reader's thumb.
      if (window.scrollY <= 24) root.style.setProperty("--header-h-rest", `${height}px`);

      root.style.setProperty("--marquee-h", `${marquee?.offsetHeight ?? 0}px`);
    };

    publish();
    const observer = new ResizeObserver(publish);
    if (headerRef.current) observer.observe(headerRef.current);
    if (marquee) observer.observe(marquee);
    window.addEventListener("resize", publish);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", publish);
    };
  }, []);

  const { data: session } = useSession();
  const pathname = usePathname();

  // The header sits tall on the hero at rest and tightens once the page moves,
  // so the marquee row doesn't eat a third of a phone screen while scrolling.
  // Subscribed rather than stored in state: the scroll position is external,
  // and this reads it without a render cascade on mount.
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 24,
    () => false // the server has no scroll position; start untightened
  );

  // The homepage runs its poster behind the chrome. Other pages open on a
  // heading, where a transparent header would float over nothing.
  const overHero = pathname === "/";

  // Transparent while the shopper is still on the poster; frosted glass the
  // moment the page moves. A header that stays transparent all the way down
  // ends up as cream type on a cream product grid.
  const transparent = overHero && !scrolled;

  // Any navigation closes the drawer — otherwise it stays open over the page
  // the shopper just asked for. Adjusted during render rather than in an
  // effect: React re-runs this component immediately and never commits the
  // intermediate "open on the new route" frame, so the drawer cannot flash.
  if (mobileOpen && drawerRoute !== null && drawerRoute !== pathname) {
    setMobileOpen(false);
    setDrawerRoute(null);
    setOpenDrawerPanel(null);
  }

  return (
    <>
      {/* Sticky, not fixed: the announcement marquee sits above it in normal
          flow and scrolls away, while the header itself stays put. Fixed
          positioning would lift the header over the marquee and hide it. */}
      <header ref={headerRef} className="sticky top-0 z-50">
        <div
          className={`border-b transition-all duration-300 ${
            transparent ? "header-over-hero" : "glass border-line"
          } ${scrolled ? "py-0" : "py-1.5"}`}
        >
          <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 lg:px-10">
            {/* Left — desktop nav, mobile menu toggle */}
            <div className="flex flex-1 items-center gap-7">
              <button
                onClick={() => {
                  setDrawerRoute(pathname);
                  setMobileOpen(true);
                }}
                className="-ml-2 p-2 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              </button>

              <nav className="hidden items-center gap-7 lg:flex">
                {AUDIENCES.map((item) => (
                  <Link key={item.label} href={item.href} className="label link-rule py-1 text-ink-soft">
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Centre — the logo.
                The shop's own lockup rather than type set to look like it, so
                the header matches the signage. One drawing, filled with
                `currentColor`: brown on the cream header, cream while it is
                floating over the hero. */}
            <Link
              href="/"
              className={`logo-link flex shrink-0 items-center transition-all duration-300 ${
                scrolled ? "py-2.5" : "py-4"
              }`}
              aria-label="Broadway Opticians, home"
              // The hat is sized from the logo, so the two stay in step when
              // the header tightens on scroll.
              style={festiveEggs ? { ["--hat-size" as string]: scrolled ? "20px" : "26px" } : undefined}
            >
              {festiveEggs && <SantaHat />}
              <LogoLockup
                className={`w-auto transition-all ${scrolled ? "h-7" : "h-9 md:h-11"}`}
              />
            </Link>

            {/* Right — utilities */}
            <div className="flex flex-1 items-center justify-end gap-1">
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2.5 text-ink-soft transition-colors hover:text-brass"
                aria-label="Search"
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </button>

              <Link
                href={session?.user ? "/account" : "/auth/login"}
                className="hidden p-2.5 text-ink-soft transition-colors hover:text-brass sm:block"
                aria-label={session?.user ? "My account" : "Sign in"}
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </Link>

              <BagButton />
            </div>
          </div>
        </div>

        {/* Category rail — the actual shopping nav, kept on its own rule so the
            brand row stays uncluttered. */}
        <div
          className={`relative hidden border-b lg:block ${
            transparent ? "header-over-hero" : "glass-raised border-line"
          }`}
          onMouseLeave={() => setOpenPanel(null)}
        >
          <nav className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-center gap-x-9 gap-y-2 px-10 py-2.5">
            {navLinks.map((link) => (
              <div
                key={link.id}
                onMouseEnter={() => setOpenPanel(link.panel ? link.id : null)}
              >
                <Link
                  href={link.href}
                  target={link.newTab ? "_blank" : undefined}
                  rel={link.newTab ? "noopener noreferrer" : undefined}
                  // Focus opens the panel too, so the menu is reachable from
                  // the keyboard and not only from a mouse.
                  onFocus={() => setOpenPanel(link.panel ? link.id : null)}
                  aria-expanded={link.panel ? openPanel === link.id : undefined}
                  className={`label link-rule flex items-center gap-1.5 transition-colors ${
                    link.highlight ? "text-brass" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {link.label}
                  {link.panel && (
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${
                        openPanel === link.id ? "rotate-180" : ""
                      }`}
                      strokeWidth={1.8}
                    />
                  )}
                </Link>
              </div>
            ))}
          </nav>

          {navLinks.map((link) =>
            link.panel && openPanel === link.id ? (
              <DesktopPanel key={link.id} panel={link.panel} />
            ) : null
          )}
        </div>
      </header>

      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}

      {/* ── Mobile drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40 animate-fade"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-paper animate-slide-left">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="display text-lg tracking-[0.06em]"><T k="layout.header.broadway">BROADWAY</T></span>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="p-1">
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              <p className="label mb-4 text-ink-muted"><T k="layout.header.shop">Shop</T></p>
              <ul className="mb-8 space-y-1">
                {navLinks.map((link) => (
                  <li key={link.id}>
                    {link.panel ? (
                      <>
                        {/* The row is a button, not a link: on a phone the
                            department opens its own list rather than jumping
                            straight to an unfiltered grid. The list itself
                            ends with "Shop all". */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenDrawerPanel((cur) => (cur === link.id ? null : link.id))
                          }
                          aria-expanded={openDrawerPanel === link.id}
                          className={`flex w-full items-center justify-between border-b border-line/60 py-3.5 text-left font-display text-xl ${
                            link.highlight ? "text-brass" : ""
                          }`}
                        >
                          {link.label}
                          <ChevronDown
                            className={`h-4 w-4 text-brass transition-transform ${
                              openDrawerPanel === link.id ? "rotate-180" : ""
                            }`}
                            strokeWidth={1.5}
                          />
                        </button>
                        {openDrawerPanel === link.id && (
                          <DrawerPanel panel={link.panel} />
                        )}
                      </>
                    ) : (
                      <Link
                        href={link.href}
                        target={link.newTab ? "_blank" : undefined}
                        rel={link.newTab ? "noopener noreferrer" : undefined}
                        className={`flex items-center justify-between border-b border-line/60 py-3.5 font-display text-xl ${
                          link.highlight ? "text-brass" : ""
                        }`}
                      >
                        {link.label}
                        <ChevronRight className="h-4 w-4 text-brass" strokeWidth={1.5} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>

              <p className="label mb-4 text-ink-muted"><T k="layout.header.for">For</T></p>
              <ul className="mb-8 flex gap-2">
                {AUDIENCES.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="label block border border-line px-4 py-2.5 text-ink-soft"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <hr className="rule-deco my-6" />

              <ul className="space-y-3.5">
                <li>
                  <Link href="/account" className="label-lg text-ink-soft">
                    {session?.user ? "My Account" : "Sign In"}
                  </Link>
                </li>
                <li>
                  <Link href="/account/orders" className="label-lg text-ink-soft">
                    <T k="layout.header.my-orders">My Orders</T>
                  </Link>
                </li>
                <li>
                  <Link href="/bo-exclusive" className="label-lg text-brass">
                    <T k="layout.header.bo-exclusive">BO Exclusive</T>
                  </Link>
                </li>
                <li>
                  <Link href="/shop-by-brand" className="label-lg text-ink-soft">
                    <T k="layout.header.shop-by-brand">Shop by Brand</T>
                  </Link>
                </li>
                <li>
                  <Link href="/stores" className="label-lg text-ink-soft">
                    <T k="layout.header.find-a-store">Find a Store</T>
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="label-lg text-ink-soft">
                    <T k="layout.header.our-story">Our Story</T>
                  </Link>
                </li>
                {session?.user && (
                  <li>
                    <button
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="label-lg text-clay"
                    >
                      <T k="layout.header.sign-out">Sign Out</T>
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** The destination line at the foot of a panel, in that panel's own words. */
function panelFooterLabel(panel: MenuPanel): string {
  if (panel.kind === "brands") return "See every house, with their marks →";
  if (panel.kind === "shop") return "Shop everything →";
  return `Shop all ${panel.title.toLowerCase()} →`;
}

/**
 * Turns a panel into plain columns of links.
 *
 * The three panel kinds differ in what they contain, not in how a column of
 * links looks, so the shape is flattened once here and both the desktop and
 * the drawer renderer below work from the result. Empty columns are dropped
 * rather than printed as a heading with nothing under it.
 */
function columnsOf(panel: MenuPanel): MenuColumn[] {
  const brandLinks = (brands: MenuBrand[]) =>
    brands.map((b) => ({ label: b.name, href: `/brands/${b.slug}` }));

  const columns: MenuColumn[] =
    panel.kind === "shop"
      ? [
          { title: "Featured brands", links: brandLinks(panel.featuredBrands) },
          { title: "Shop for", links: panel.genders },
          { title: "Category", links: panel.categories },
        ]
      : panel.kind === "department"
        ? [
            { title: "Shop for", links: panel.genders },
            { title: "Top brands", links: brandLinks(panel.topBrands) },
            { title: "Exclusive luxury", links: brandLinks(panel.luxuryBrands) },
          ]
        : [];

  return columns.filter((c) => c.links.length > 0);
}

/**
 * Where a house in the menu should send someone: its own page, always.
 *
 * A house with nothing on the shelf used to be thrown straight out to
 * WhatsApp from here. The shop asked for the opposite — every brand clickable,
 * and the asking done on the brand's own page, which already carries the
 * enquiry, the house's colours and the shop underneath it. Throwing a visitor
 * off the site before they had seen anything lost the sale the enquiry was
 * meant to win.
 */
function brandHref(brand: MenuBrand): string {
  return `/brands/${brand.slug}`;
}

/**
 * Every house as plain text, alphabetically — what drops out of Shop by Brand.
 *
 * Names, not logos. A wall of marks in a dropdown is slow to read and slower
 * to scan for one name, and sixty logos is a lot of weight to pull down on
 * every hover. The logos are the reward for clicking through, which is where
 * they can be given the room they need.
 */
function BrandNameList({
  brands,
  compact = false,
}: {
  brands: MenuBrand[];
  compact?: boolean;
}) {
  // CSS columns, not a grid. A grid fills left to right, so the alphabet
  // ran Akila, Akoni, Alexander McQueen across the top row and you read it
  // in rows while the eye wants to read a list down a column. Columns flow
  // top to bottom and wrap at the end, which is how a printed directory
  // sets a name list -- and it needs no row count worked out in advance,
  // so the shop can add houses without the layout being retuned.
  return (
    <ul
      className={`gap-x-8 [column-fill:balance] ${
        compact ? "columns-2" : "columns-4 xl:columns-6"
      }`}
    >
      {brands.map((brand) => (
        // break-inside-avoid so a long house name is never split with half
        // of it at the foot of one column and half at the head of the next.
        <li key={brand.slug} className="break-inside-avoid">
          <Link
            href={brandHref(brand)}
            className={`label block py-1.5 text-[0.65rem] transition-colors hover:text-brass ${
              brand.stocked ? "text-ink-soft" : "text-ink-muted"
            }`}
          >
            {brand.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The mega-panel that drops out of a link on desktop. *
 * Four columns, in the order the shop asked for: who it is for, the shapes we
 * actually stock, the houses worth naming and the few that are not for
 * everyone. A column with nothing in it is left out rather than printed as an
 * empty heading.
 */
function DesktopPanel({ panel }: { panel: MenuPanel }) {
  const columns = columnsOf(panel);

  return (
    <div className="menu-panel absolute inset-x-0 top-full z-50 border-b border-line bg-paper shadow-[0_18px_40px_-28px_rgba(42,31,23,0.5)]">
      <div className="mx-auto max-w-[1500px] px-10 py-9">
        {panel.kind === "brands" ? (
          <>
            <p className="label text-brass"><T k="layout.header.every-house-we-carry">Every house we carry</T></p>
            <div className="mt-6">
              <BrandNameList brands={panel.brands} />
            </div>
          </>
        ) : (
          <div
            className="grid gap-x-10 gap-y-8"
            style={{
              gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
            }}
          >
            {columns.map((column) => (
              <div key={column.title}>
                <p className="label text-brass">{column.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="label text-[0.68rem] text-ink-soft transition-colors hover:text-ink"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 border-t border-line pt-5">
          <Link href={panel.allHref} className="label link-rule text-ink">
            {panelFooterLabel(panel)}
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * The same panel inside the phone drawer, stacked rather than columned.
 *
 * Shapes and brands are laid out as tappable chips: a phone menu of forty
 * underlined links is a scroll nobody finishes.
 */
function DrawerPanel({ panel }: { panel: MenuPanel }) {
  const groups = columnsOf(panel);

  return (
    <div className="border-b border-line/60 bg-paper-raised px-4 py-5">
      {panel.kind === "brands" ? (
        <>
          <p className="label text-[0.55rem] text-brass"><T k="layout.header.every-house-we-carry-2">Every house we carry</T></p>
          <div className="mt-3">
            <BrandNameList brands={panel.brands} compact />
          </div>
        </>
      ) : (
        groups.map((group) => (
          <div key={group.title} className="mb-5 last:mb-0">
            <p className="label text-[0.55rem] text-brass">{group.title}</p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="label block border border-line bg-paper px-3.5 py-2 text-[0.6rem] text-ink-soft"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      <Link href={panel.allHref} className="label mt-5 block border-t border-line pt-4 text-brass">
        {panelFooterLabel(panel)}
      </Link>
    </div>
  );
}
