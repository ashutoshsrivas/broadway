import { SETTING_KEYS, type SettingKey, settingOn } from "@/lib/settings";

/**
 * The festive trim: a seasonal layer over the house palette.
 *
 * Deliberately a switch in the database rather than a December date check in
 * the code. A shop decorates when it chooses to, and the one thing worse than
 * no decorations is decorations nobody can take down — so this is read fresh
 * on every request and turns off the moment the admin says so.
 *
 * The optional end date is a second safety net for the opposite mistake:
 * garlands still up in March because nobody remembered.
 */
export type Festive = {
  /** Show the trim right now. */
  on: boolean;
  /** Falling snow, the divisive half, on its own switch. */
  snow: boolean;
  /** The small surprises: the hat, the holly, the flurry. */
  eggs: boolean;
  /** The festive line that leads the notice strip. May be empty. */
  greeting: string;
  /** The end date as written in the admin, or "" if none was set. */
  until: string;
  /** The switch is on but the end date has passed — the admin says so. */
  lapsed: boolean;
};

/** Today in Asia/Kolkata as YYYY-MM-DD. The shop is in Mussoorie; the server
 *  may not be, and "is it still Christmas" should be answered in shop time. */
function todayInIndia(): string {
  // en-CA formats as YYYY-MM-DD, which compares correctly as a plain string.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function getFestive(settings: Partial<Record<SettingKey, string>>): Festive {
  const enabled = settingOn(settings, SETTING_KEYS.christmasEnabled);
  const until = (settings[SETTING_KEYS.christmasUntil] ?? "").trim();

  // A malformed date must not silently hide the trim the shop switched on, so
  // only a well-formed date in the past counts as lapsed.
  const dated = /^\d{4}-\d{2}-\d{2}$/.test(until);
  const lapsed = enabled && dated && until < todayInIndia();

  return {
    on: enabled && !lapsed,
    snow: enabled && !lapsed && settingOn(settings, SETTING_KEYS.christmasSnow),
    eggs: enabled && !lapsed && settingOn(settings, SETTING_KEYS.christmasEggs),
    greeting: (settings[SETTING_KEYS.christmasGreeting] ?? "").trim(),
    until,
    lapsed,
  };
}
