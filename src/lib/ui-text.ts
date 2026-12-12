import type { SettingKey } from "@/lib/settings";

/**
 * The labels the shop has rewritten.
 *
 * Every button and line of interface wording on the site carries its own
 * default in the component, so this is only ever the differences — on a shop
 * that has edited nothing it is an empty object, and nothing is sent to the
 * browser at all.
 */
export const UI_PREFIX = "ui.";

export function uiOverrides(
  settings: Partial<Record<SettingKey, string>>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(settings as Record<string, string | undefined>)) {
    if (key.startsWith(UI_PREFIX) && value) out[key] = value;
  }
  return out;
}
