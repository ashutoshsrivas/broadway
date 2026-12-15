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
import { getFestive } from "@/lib/christmas";
import { Snowfall } from "@/components/store/Snowfall";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";
import { getEditState } from "@/lib/edit-mode";
import { EditMode } from "@/components/edit/EditMode";
import { EditSpot } from "@/components/edit/EditSpot";
import { uiOverrides } from "@/lib/ui-text";
import { T } from "@/components/edit/T";

// The catalogue changes from the admin panel, so the storefront renders per
// request rather than being frozen at build time.
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // Fetched once here and handed to the client header, so the nav needs no
  // round-trip of its own.
  const [navLinks, promo, settings, edit] = await Promise.all([
    getMenu(),
    getPromo(),
    getSettings(),
    // Costs nothing for a visitor with no session cookie, which is nearly
    // everyone; see lib/edit-mode.
    getEditState(),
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

  // ── The festive trim ──
  // The greeting leads the existing notice strip rather than adding a second
  // band: one strip that says something seasonal beats two competing for the
  // top of the page. If the strip is switched off but a greeting is written,
  // the strip comes back carrying only that, so the line is never written
  // into a void.
  const festive = getFestive(settings);
  const festiveNotices = festive.on && festive.greeting ? [festive.greeting, ...notices] : notices;
  const showStrip = announcementOn || (festive.on && Boolean(festive.greeting));

  return (
    // `contents` keeps the wrapper out of the layout entirely — the header,
    // main and footer stay direct flex children of body — while still giving
    // the festive stylesheet one ancestor to hang every seasonal rule on.
    <EditMode
      admin={edit.admin}
      editing={edit.editing}
      // Only the labels the shop has actually rewritten travel to the
      // browser. On a site nobody has edited this is an empty object.
      overrides={uiOverrides(settings)}
    >
      <div className={festive.on ? "contents season-christmas" : "contents"}>
        {settingOn(settings, SETTING_KEYS.comingSoonEnabled) && (
          <p className="label bg-brass px-5 py-2 text-center text-[0.6rem] text-ink">
            <T k="page.layout.coming-soon-is-on-visitors-see">Coming soon is on — visitors see the holding page. You are signed in as an admin.</T>
          </p>
        )}
        {showStrip && (
          <EditSpot label="The notice strip" keys={[SETTING_KEYS.announcementNotices]}>
            <AnnouncementBar
              notices={announcementOn ? festiveNotices : [festive.greeting]}
              festive={festive.on}
            />
          </EditSpot>
        )}
        <Header navLinks={navLinks} festiveEggs={festive.eggs} />
        <main className="flex-1">{children}</main>
        <Footer contact={getContact(settings)} festiveEggs={festive.eggs} />
        <CartDrawer />
        <WelcomeOffer promo={promo} />
        <WhatsAppButton
          number={settings[SETTING_KEYS.whatsappNumber]}
          message={settings[SETTING_KEYS.whatsappGreeting]}
        />
        {festive.snow && <Snowfall />}
      </div>
    </EditMode>
  );
}
