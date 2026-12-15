import { lookup } from "dns/promises";
import { isIP } from "net";

/**
 * Fetching a URL the browser handed us, without turning the server into a
 * proxy for the network it sits on.
 *
 * The admin can drop an image dragged from another tab, which gives us a URL
 * rather than a file. Fetching that from the server is a textbook SSRF hole
 * if taken at face value: "http://169.254.169.254/latest/meta-data/" is a
 * valid URL, and on EC2 it answers with instance credentials.
 *
 * So every hop is resolved and checked before the request is made, not after
 * -- a public hostname can redirect to a private one, and a DNS record can
 * point at 127.0.0.1 just as easily as anywhere else.
 */

const MAX_HOPS = 3;

/**
 * The IPv4 address inside an IPv4-mapped or IPv4-compatible IPv6 address, in
 * dotted form -- whichever of the several spellings arrived.
 */
function embeddedIPv4(v6: string): string | null {
  // ::ffff:1.2.3.4 and ::1.2.3.4, when the dotted tail survived parsing.
  const dotted = v6.match(/^::(ffff:)?((?:\d{1,3}\.){3}\d{1,3})$/);
  if (dotted) return dotted[2];

  // ::ffff:0102:0304, ::ffff:0:0102:0304 (translated), and ::0102:0304.
  const hex = v6.match(/^::(?:ffff:)?(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const high = parseInt(hex[1], 16);
    const low = parseInt(hex[2], 16);
    return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
  }
  return null;
}

/** Private, loopback, link-local and carrier ranges — anything not the open internet. */
function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v6 = ip.toLowerCase().replace(/^\[|\]$/g, "");
    if (v6 === "::1" || v6 === "::") return true;
    if (/^f[cd]/.test(v6)) return true;          // unique-local fc00::/7
    if (/^fe[89ab]/.test(v6)) return true;        // link-local fe80::/10

    // An IPv4 address embedded in an IPv6 one. Worth spelling out, because
    // this is the hole that is easy to leave open: WHATWG URL parsing
    // rewrites "::ffff:169.254.169.254" as "::ffff:a9fe:a9fe" before any of
    // this runs, so matching on dotted quads alone checks a form the code
    // will never actually see, and the cloud metadata address walks through.
    const embedded = embeddedIPv4(v6);
    if (embedded) return isPrivateAddress(embedded);
    return false;
  }

  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;        // link-local, and the cloud metadata address
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a >= 224) return true;                      // multicast and reserved
  return false;
}

/** Throws unless the URL is http(s) and every address behind it is public. */
async function assertReachableAndPublic(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("That does not look like a web address.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https addresses can be fetched.");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);

  if (addresses.length === 0) throw new Error("That address could not be resolved.");
  if (addresses.some(isPrivateAddress)) {
    throw new Error("That address is on a private network and cannot be fetched.");
  }
  return url;
}

export type RemoteImage = { buffer: Buffer; contentType: string };

/**
 * Fetch an image by URL, following redirects by hand so each destination is
 * checked before it is requested, and stopping the moment the body exceeds
 * what the caller will accept.
 */
export async function fetchRemoteImage(
  raw: string,
  { maxBytes, allowedTypes }: { maxBytes: number; allowedTypes: Set<string> },
): Promise<RemoteImage> {
  let target = raw;

  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const url = await assertReachableAndPublic(target);

    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      // No cookies, no credentials, and a plain identity: this is the server
      // fetching a picture, not the shop announcing itself to a third party.
      headers: { accept: "image/*" },
    }).catch(() => null);

    if (!res) throw new Error("That image could not be fetched.");

    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      if (!next) throw new Error("That image could not be fetched.");
      target = new URL(next, url).toString();
      continue;
    }

    if (!res.ok) throw new Error(`That image could not be fetched (${res.status}).`);

    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!allowedTypes.has(contentType)) {
      throw new Error("That link is not a JPG, PNG, WebP or AVIF image.");
    }

    // Checked before reading as well as while reading: a declared length is
    // worth rejecting on, and a missing or lying one is caught by the count.
    const declared = Number(res.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error("That image is too large.");
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = res.body?.getReader();
    if (!reader) throw new Error("That image could not be fetched.");
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("That image is too large.");
      }
      chunks.push(value);
    }

    return { buffer: Buffer.concat(chunks), contentType };
  }

  throw new Error("That link redirects too many times.");
}
