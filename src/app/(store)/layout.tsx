import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { getPromo } from "@/lib/promo";
import { getMenu } from "@/lib/menu";
import { SETTING_KEYS, getSettings, settingOn } from "@/lib/settings";
import { getContact } from "@/lib/contact";
import { WelcomeOffer } from "@/components/store/WelcomeOffer";
import { ComingSoon } from "@/components/store/ComingSoon";
import { isAdmin } from "@/lib/auth";

// The catalogue changes from the admin panel, so the storefront renders per
// request rather than being frozen at build time.
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // Fetched once here and handed to the client header, so the nav needs no
  // round-trip of its own.
  const [navLinks, promo, settings] = await Promise.all([
    getMenu(),
    getPromo(),
    getSettings(),
  ]);

  // ── The holding page ──
  // Gated in the layout rather than in middleware: the switch lives in the
  // database, and middleware runs on the edge where there is no Prisma. This
  // wraps every storefront route and nothing else, so /admin and /auth stay
  // reachable — which is what lets the shop turn the switch back off.
  //
  // An admin sees the real site. Checking that costs a session lookup, so it
  // is only done when the switch is actually on.
  if (settingOn(settings, SETTING_KEYS.comingSoonEnabled)) {
    const admin = await isAdmin();
    if (!admin) {
      return (
        <ComingSoon
          heading={settings[SETTING_KEYS.comingSoonHeading]}
          message={settings[SETTING_KEYS.comingSoonMessage]}
          note={settings[SETTING_KEYS.comingSoonNote]}
          contact={getContact(settings)}
        />
      );
    }
  }

  const announcementOn = settingOn(settings, SETTING_KEYS.announcementEnabled);
  const notices = (settings[SETTING_KEYS.announcementNotices] ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <>
      {settingOn(settings, SETTING_KEYS.comingSoonEnabled) && (
        <p className="label bg-brass px-5 py-2 text-center text-[0.6rem] text-ink">
          Coming soon is on — visitors see the holding page. You are signed in as an admin.
        </p>
      )}
      {announcementOn && <AnnouncementBar notices={notices} />}
      <Header navLinks={navLinks} whatsapp={settings[SETTING_KEYS.whatsappNumber]} />
      <main className="flex-1">{children}</main>
      <Footer contact={getContact(settings)} />
      <CartDrawer />
      <WelcomeOffer promo={promo} />
    </>
  );
}
