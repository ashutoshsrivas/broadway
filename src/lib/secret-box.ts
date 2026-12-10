import crypto from "crypto";

/**
 * Encryption for the few settings that are secrets rather than preferences.
 *
 * The rest of StoreSetting is shop copy and switches — plain text is right for
 * those. A payment key secret is different: it can take money, refund money
 * and read every customer's order. Stored plainly it would sit in the table,
 * in every mysqldump, and in whatever backup the host keeps, and anyone who
 * ever saw one of those would have it.
 *
 * So the value in the row is ciphertext, and the key that opens it lives in
 * the server's environment. Lose the database and the keys are still safe;
 * you need both halves, which is the point.
 *
 * AES-256-GCM: the tag means a tampered row fails to decrypt rather than
 * quietly yielding different bytes.
 *
 * The encryption key is derived from AUTH_SECRET, which already exists, is
 * already secret and is already required for the site to run — a second
 * secret to lose would only be a second thing to lose. The consequence is
 * that rotating AUTH_SECRET makes the stored payment keys unreadable; they
 * are re-entered in the admin, which takes a minute and is the correct
 * behaviour for a key that is no longer protected by what it was sealed with.
 */

const PREFIX = "v1";

function key(): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "AUTH_SECRET is not set, so stored secrets cannot be encrypted or read."
    );
  }
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PREFIX, iv.toString("base64"), tag.toString("base64"), ct.toString("base64")].join(":");
}

/**
 * Returns null rather than throwing on anything that will not open — a row
 * written before this existed, a truncated value, a database restored next to
 * a different AUTH_SECRET. The caller then behaves as though the secret were
 * never set, which for a payment key means the online option disappears and
 * the shop falls back to Cash on Delivery. That is a bad afternoon; a thrown
 * error on every checkout render would be a bad week.
 */
export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== PREFIX) return null;

  try {
    const [, ivB64, tagB64, ctB64] = parts;
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key(),
      Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const out = Buffer.concat([
      decipher.update(Buffer.from(ctB64, "base64")),
      decipher.final(),
    ]);
    return out.toString("utf8");
  } catch {
    return null;
  }
}

/** What the admin screen may show: enough to recognise a key, not to use it. */
export function maskSecret(plain: string | null): string | null {
  if (!plain) return null;
  if (plain.length <= 8) return "••••";
  return `••••${plain.slice(-4)}`;
}
