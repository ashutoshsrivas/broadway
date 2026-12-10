import crypto from "crypto";
import Razorpay from "razorpay";
import { db } from "@/lib/db";
import { SETTING_KEYS } from "@/lib/settings";
import { decryptSecret } from "@/lib/secret-box";

export type RazorpayConfig = {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
};

/**
 * Where the gateway credentials come from.
 *
 * The server's environment wins. A key in .env is the stronger place to keep
 * one -- it needs a shell on the box to read, where the admin screen needs
 * only a password -- so a shop that has set it there keeps that arrangement
 * and this code does not quietly start preferring a weaker copy.
 *
 * Failing that, the admin's own settings, which is how a shop with no one to
 * hand an SSH key to can still turn payments on, rotate a leaked secret at
 * four on a Friday, and see what is set without asking anybody.
 *
 * Read on each call rather than cached. A gateway key changes about twice a
 * year, and when it does -- usually because the last one leaked -- it needs to
 * take effect now, not whenever the process happens to restart.
 */
export async function razorpayConfig(): Promise<RazorpayConfig | null> {
  const envId = process.env.RAZORPAY_KEY_ID?.trim();
  const envSecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (envId && envSecret) {
    return {
      keyId: envId,
      keySecret: envSecret,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null,
    };
  }

  const rows = await db.storeSetting.findMany({
    where: {
      key: {
        in: [
          SETTING_KEYS.razorpayKeyId,
          SETTING_KEYS.razorpayKeySecret,
          SETTING_KEYS.razorpayWebhookSecret,
        ],
      },
    },
  });
  const at = (k: string) => rows.find((r) => r.key === k)?.value ?? null;

  const keyId = at(SETTING_KEYS.razorpayKeyId)?.trim() || null;
  const keySecret = decryptSecret(at(SETTING_KEYS.razorpayKeySecret));
  if (!keyId || !keySecret) return null;

  return {
    keyId,
    keySecret,
    webhookSecret: decryptSecret(at(SETTING_KEYS.razorpayWebhookSecret)),
  };
}

/**
 * Razorpay is optional. With no keys configured the store still works — the
 * checkout just offers Cash on Delivery only, rather than showing an online
 * option that would fail at the gateway.
 */
export async function isRazorpayConfigured(): Promise<boolean> {
  return (await razorpayConfig()) !== null;
}

export async function razorpay(): Promise<Razorpay> {
  const config = await razorpayConfig();
  if (!config) {
    throw new Error("Razorpay is not configured (no keys in the environment or the admin).");
  }
  return new Razorpay({ key_id: config.keyId, key_secret: config.keySecret });
}

/**
 * Verify the checkout handshake: Razorpay signs `order_id|payment_id` with the
 * key secret. Anything that does not match is treated as unpaid — the browser
 * is never believed about whether money moved.
 *
 * Compared with `timingSafeEqual` so a wrong signature leaks no information
 * through response timing.
 */
export async function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): Promise<boolean> {
  const secret = (await razorpayConfig())?.keySecret;
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Whether the webhook endpoint is armed.
 *
 * Kept separate from the API keys on purpose: the webhook secret is its own
 * value, set when the endpoint is registered in the Razorpay dashboard, and
 * the shop can hold working keys without having registered one yet.
 */
export async function isWebhookConfigured(): Promise<boolean> {
  return Boolean((await razorpayConfig())?.webhookSecret);
}

/**
 * Verify a webhook delivery.
 *
 * Razorpay signs the exact bytes it sent with the webhook secret, so this must
 * be handed the raw request body — parse it first and a re-serialised object
 * will differ by a space somewhere and never match.
 *
 * Unlike the checkout handshake there is no order id to look up first, so an
 * unsigned caller must get nothing at all from this endpoint: anyone can POST
 * to it, and without this check anyone could mark any order paid.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string
): Promise<boolean> {
  const secret = (await razorpayConfig())?.webhookSecret;
  if (!secret || !signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export type RazorpayAdminView = {
  /** Where the live values come from, which decides whether the form is usable. */
  source: "env" | "admin" | "none";
  keyId: string;
  /** "live", "test", or null when no key id is set. */
  mode: "live" | "test" | null;
  secretSet: boolean;
  webhookSet: boolean;
};

/**
 * What the admin screen is allowed to know: whether each value is set, and
 * which mode the key id implies. No secret is returned, masked or otherwise.
 * A screen cannot leak what it was never given.
 */
export async function razorpayAdminView(): Promise<RazorpayAdminView> {
  const envId = process.env.RAZORPAY_KEY_ID?.trim();
  const envSecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const fromEnv = Boolean(envId && envSecret);

  const rows = await db.storeSetting.findMany({
    where: {
      key: {
        in: [
          SETTING_KEYS.razorpayKeyId,
          SETTING_KEYS.razorpayKeySecret,
          SETTING_KEYS.razorpayWebhookSecret,
        ],
      },
    },
  });
  const at = (k: string) => rows.find((r) => r.key === k)?.value ?? null;

  const keyId = fromEnv ? envId! : at(SETTING_KEYS.razorpayKeyId)?.trim() || "";
  const secretSet = fromEnv ? true : Boolean(at(SETTING_KEYS.razorpayKeySecret));
  const webhookSet = fromEnv
    ? Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim())
    : Boolean(at(SETTING_KEYS.razorpayWebhookSecret));

  const mode = keyId.startsWith("rzp_live_")
    ? ("live" as const)
    : keyId.startsWith("rzp_test_")
      ? ("test" as const)
      : null;

  return {
    source: fromEnv ? "env" : keyId && secretSet ? "admin" : "none",
    keyId,
    mode,
    secretSet,
    webhookSet,
  };
}
