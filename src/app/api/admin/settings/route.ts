import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getSettings, putSettings, SETTING_KEYS } from "@/lib/settings";
import { encryptSecret } from "@/lib/secret-box";

/**
 * Settings that hold a secret rather than a preference. They are encrypted on
 * the way in and never sent back out — not even as ciphertext, which has no
 * use on a settings screen and every use to someone who should not have it.
 */
const SECRET_KEYS: string[] = [
  SETTING_KEYS.razorpayKeySecret,
  SETTING_KEYS.razorpayWebhookSecret,
];

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const settings = await getSettings();
  for (const key of SECRET_KEYS) {
    delete (settings as Record<string, string | undefined>)[key];
  }

  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // putSettings ignores unknown keys, so a stray field cannot write junk rows.
  const entries = Object.fromEntries(
    Object.entries(body as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")])
  );

  // Seal the secrets before they reach the table. An empty value is left empty
  // so that clearing a key still works: putSettings reads that as "delete the
  // row", which is how a shop turns the gateway back off.
  for (const key of SECRET_KEYS) {
    const value = entries[key];
    if (typeof value === "string" && value.trim()) {
      entries[key] = encryptSecret(value.trim());
    }
  }

  try {
    await putSettings(entries);
  } catch (err) {
    // The likeliest cause is a missing AUTH_SECRET, which encryptSecret throws
    // on. Saying so beats a generic failure on a screen about payment keys.
    console.error("Saving settings failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
