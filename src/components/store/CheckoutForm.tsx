"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import toast from "react-hot-toast";
import { Lock, Banknote, CreditCard } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useCartPricing } from "@/lib/use-cart-pricing";
import { SHIPPING_COPY, SHIPPING_METHODS, type ShippingMethod } from "@/lib/shipping";
import { formatPrice } from "@/lib/utils";
import { shippingFor } from "@/lib/shipping";
import { useHydrated } from "@/lib/use-hydrated";
import { T } from "@/components/edit/T";

type Prefill = { name: string; email: string; phone: string };

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutForm({
  prefill,
  onlinePaymentAvailable,
}: {
  prefill: Prefill;
  onlinePaymentAvailable: boolean;
}) {
  const router = useRouter();
  const { items, clearCart } = useCartStore();
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("STANDARD");
  const { priced, stale } = useCartPricing(shippingMethod);
  const hydrated = useHydrated();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<"RAZORPAY" | "COD">(
    onlinePaymentAvailable ? "RAZORPAY" : "COD"
  );
  const [giftCode, setGiftCode] = useState("");
  const [gift, setGift] = useState<{ code: string; applies: number; balance: number } | null>(null);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [checkingGift, setCheckingGift] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promo, setPromo] = useState<{ amount: number; percent: number; code: string } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [email, setEmail] = useState(prefill.email);

  // An empty bag has nothing to check out — send them back rather than showing
  // a ₹0 form. Waits for hydration so a restored cart isn't mistaken for empty.
  useEffect(() => {
    if (hydrated && items.length === 0 && !submitting) router.replace("/cart");
  }, [hydrated, items.length, submitting, router]);

  if (!hydrated || items.length === 0) return <div className="h-96" />;

  // Server prices, so the figure the shopper agrees to is the figure the
  // gateway is asked for.
  const applyGift = async () => {
    const code = giftCode.trim();
    if (!code) return;

    setCheckingGift(true);
    setGiftError(null);

    const res = await fetch("/api/gift-cards", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal: Math.max(0, (priced?.subtotal ?? 0) - (promo?.amount ?? 0)) }),
    });
    const data = await res.json().catch(() => ({}));
    setCheckingGift(false);

    if (!res.ok) {
      setGift(null);
      setGiftError(data.error ?? "That card could not be used.");
      return;
    }
    setGift({ code: data.code, applies: data.applies, balance: data.balance });
  };

  const subtotal = priced?.subtotal ?? 0;
  const shipping = priced?.shipping ?? shippingFor(subtotal);
  const unavailable = priced?.lines.filter((l) => !l.available) ?? [];
  const discount = promo?.amount ?? 0;
  // A card comes off what is left after any offer, and cannot take the order
  // below zero. The server recomputes all of this; these figures are only
  // what the shopper is shown while deciding.
  const afterDiscount = Math.max(0, subtotal - discount);
  const giftApplied = gift ? Math.min(gift.applies, afterDiscount) : 0;
  const total = Math.max(0, afterDiscount - giftApplied) + shipping;

  /** Ask the server whether this code applies. The answer is advisory —
   *  /api/orders re-checks it when the order is actually created. */
  const applyPromo = async () => {
    const code = promoCode.trim();
    if (!code) return;
    if (!email.trim()) {
      setPromoError("Enter your email first — the offer is for first orders.");
      return;
    }

    setCheckingPromo(true);
    setPromoError(null);

    const res = await fetch("/api/promo/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        email: email.trim(),
        shippingMethod,
        giftCardCode: gift?.code,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          lensOption: i.lensOption,
        })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setCheckingPromo(false);

    if (!data.ok) {
      setPromo(null);
      setPromoError(data.reason ?? "That code isn't recognised.");
      return;
    }
    setPromo({ amount: data.amount, percent: data.percent, code: data.code });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      line1: String(form.get("line1") ?? ""),
      line2: String(form.get("line2") ?? ""),
      city: String(form.get("city") ?? ""),
      state: String(form.get("state") ?? ""),
      pincode: String(form.get("pincode") ?? ""),
      notes: String(form.get("notes") ?? ""),
      paymentMethod: method,
      promoCode: promo?.code,
      // Only ids and quantities go over the wire; the server prices the bag.
      shippingMethod,
      giftCardCode: gift?.code,
      items: items.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        lensOption: i.lensOption,
      })),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Could not place your order.");
        setSubmitting(false);
        return;
      }

      if (method === "COD") {
        clearCart();
        router.push(`/checkout/success?order=${data.orderNumber}`);
        return;
      }

      openRazorpay(data, payload);
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  const openRazorpay = (
    data: { razorpayOrderId: string; amount: number; keyId: string; orderNumber: string },
    payload: { name: string; email: string; phone: string }
  ) => {
    if (!window.Razorpay) {
      setError("The payment window could not load. Please try again.");
      setSubmitting(false);
      return;
    }

    const checkout = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: "INR",
      name: "Broadway Opticians",
      description: `Order ${data.orderNumber}`,
      order_id: data.razorpayOrderId,
      prefill: { name: payload.name, email: payload.email, contact: payload.phone },
      theme: { color: "#2A1F17" },
      // The browser's word that payment succeeded is not enough — the order is
      // only marked paid once the server verifies the signature.
      handler: async (response: RazorpayResponse) => {
        try {
          const verify = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const result = await verify.json();

          if (!verify.ok) {
            setError(result.error ?? "We could not confirm your payment.");
            setSubmitting(false);
            return;
          }

          clearCart();
          router.push(`/checkout/success?order=${result.orderNumber}`);
        } catch {
          setError("Payment went through but confirmation failed. Please contact us.");
          setSubmitting(false);
        }
      },
      modal: {
        ondismiss: () => {
          setSubmitting(false);
          toast("Payment cancelled — your order is still saved as pending.");
        },
      },
    });

    checkout.open();
  };

  return (
    <>
      {onlinePaymentAvailable && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      )}

      <form onSubmit={handleSubmit} className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div className="space-y-10">
          <section>
            <h2 className="label-lg"><T k="store.checkoutform.contact">Contact</T></h2>
            <hr className="rule-deco mt-4 mb-6" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="name" label="Full name" defaultValue={prefill.name} required />
              <Field name="phone" label="Phone" type="tel" defaultValue={prefill.phone} required />
              <div className="sm:col-span-2">
                <label className="block">
                  <span className="label text-ink-muted"><T k="store.checkoutform.email">Email</T></span>
                  <input
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="field mt-1.5"
                  />
                </label>
              </div>
            </div>
          </section>

          <section>
            <h2 className="label-lg"><T k="store.checkoutform.shipping-address">Shipping Address</T></h2>
            <hr className="rule-deco mt-4 mb-6" />
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field name="line1" label="Address" required />
              </div>
              <div className="sm:col-span-2">
                <Field name="line2" label="Apartment, landmark (optional)" />
              </div>
              <Field name="city" label="City" required />
              <Field name="state" label="State" required />
              <Field name="pincode" label="PIN code" inputMode="numeric" maxLength={6} required />
            </div>
          </section>

          <section>
            <h2 className="label-lg"><T k="store.checkoutform.delivery">Delivery</T></h2>
            <hr className="rule-deco mt-4 mb-6" />
            <div className="space-y-3">
              {SHIPPING_METHODS.map((option) => {
                const copy = SHIPPING_COPY[option];
                const selected = shippingMethod === option;
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-start gap-4 border p-5 transition-colors ${
                      selected ? "border-ink bg-paper-raised" : "border-line hover:border-ink-muted"
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={option}
                      checked={selected}
                      onChange={() => setShippingMethod(option)}
                      className="mt-1 h-4 w-4 accent-[#2A1F17]"
                    />
                    <span className="flex-1">
                      <span className="label flex flex-wrap items-baseline gap-x-3">
                        {copy.label}
                        <span className="text-[0.6rem] text-brass">{copy.days}</span>
                      </span>
                      <span className="mt-1.5 block text-xs text-ink-muted">{copy.note}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="label-lg"><T k="store.checkoutform.payment">Payment</T></h2>
            <hr className="rule-deco mt-4 mb-6" />
            <div className="space-y-3">
              {onlinePaymentAvailable && (
                <PaymentOption
                  icon={CreditCard}
                  title="Pay Online"
                  note="Card, UPI, net banking or wallet — secured by Razorpay"
                  checked={method === "RAZORPAY"}
                  onChange={() => setMethod("RAZORPAY")}
                />
              )}
              <PaymentOption
                icon={Banknote}
                title="Cash on Delivery"
                note="Pay the courier when your frames arrive"
                checked={method === "COD"}
                onChange={() => setMethod("COD")}
              />
            </div>
          </section>

          <section>
            <h2 className="label-lg"><T k="store.checkoutform.order-notes">Order Notes</T></h2>
            <hr className="rule-deco mt-4 mb-6" />
            <textarea
              name="notes"
              rows={3}
              placeholder="Prescription details, delivery instructions…"
              className="field resize-none"
            />
          </section>
        </div>

        {/* ── Summary ── */}
        <aside className="lg:sticky lg:top-[124px] lg:self-start">
          <div className="border border-line bg-paper-raised p-7">
            <h2 className="label-lg"><T k="store.checkoutform.your-order">Your Order</T></h2>
            <hr className="rule-deco my-5" />

            <ul className="mb-5 max-h-72 space-y-4 overflow-y-auto">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-paper-sunk">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] text-paper">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm">{item.name}</p>
                    <p className="text-xs text-ink-muted">
                      {item.colorName}
                      {item.lensOption && <> · {item.lensOption}</>}
                    </p>
                  </div>
                  {(() => {
                    const line = priced?.lines.find((l) => l.variantId === item.variantId);
                    if (!line) return <span className="shrink-0 text-sm text-ink-muted">…</span>;
                    if (!line.available) {
                      return <span className="label shrink-0 text-clay">{line.issue}</span>;
                    }
                    return (
                      <span className={`shrink-0 text-sm ${stale ? "opacity-50" : ""}`}>
                        {formatPrice(line.totalPrice)}
                      </span>
                    );
                  })()}
                </li>
              ))}
            </ul>

            {/* ── Offer code ── */}
            <div className="border-t border-line pt-5">
              {promo ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="label text-brass">
                    ◆ {promo.code} — {promo.percent}<T k="store.checkoutform.off">% off</T>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPromo(null);
                      setPromoCode("");
                    }}
                    className="label text-ink-muted hover:text-clay"
                  >
                    <T k="store.checkoutform.remove">Remove</T>
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        // Enter here applies the code; it must not submit the
                        // whole order before the discount has been applied.
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void applyPromo();
                        }
                      }}
                      placeholder="Offer code"
                      className="field-box flex-1 uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => void applyPromo()}
                      disabled={checkingPromo || !promoCode.trim()}
                      className="btn-outline label shrink-0 px-5"
                    >
                      {checkingPromo ? "…" : "Apply"}
                    </button>
                  </div>
                  {promoError && <p className="mt-2 text-xs text-clay">{promoError}</p>}
                </>
              )}
            </div>

            {/* ── Gift card ── */}
            <div className="mt-4 border-t border-line pt-5">
              {gift ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm">
                    <span className="label text-brass">{gift.code}</span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {formatPrice(Math.max(0, gift.balance - giftApplied))} <T k="store.checkoutform.left-after-this-order">left after this order</T>
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGift(null);
                      setGiftCode("");
                    }}
                    className="label text-ink-muted hover:text-clay"
                  >
                    <T k="store.checkoutform.remove-2">Remove</T>
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      value={giftCode}
                      onChange={(e) => setGiftCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void applyGift();
                        }
                      }}
                      placeholder="Gift card code"
                      className="field-box flex-1 uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => void applyGift()}
                      disabled={checkingGift || !giftCode.trim()}
                      className="btn-outline label shrink-0 px-5"
                    >
                      {checkingGift ? "…" : "Apply"}
                    </button>
                  </div>
                  {giftError && <p className="mt-2 text-xs text-clay">{giftError}</p>}
                </>
              )}
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft"><T k="store.checkoutform.subtotal">Subtotal</T></dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-clay">
                  <dt><T k="store.checkoutform.offer">Offer (</T>{promo?.percent}%)</dt>
                  <dd>−{formatPrice(discount)}</dd>
                </div>
              )}
              {giftApplied > 0 && (
                <div className="flex justify-between text-forest">
                  <dt><T k="store.checkoutform.gift-card">Gift card</T></dt>
                  <dd>−{formatPrice(giftApplied)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-soft">
                  <T k="store.checkoutform.shipping">Shipping</T>
                  <span className="ml-2 text-xs text-ink-muted">
                    {SHIPPING_COPY[shippingMethod].label} · {SHIPPING_COPY[shippingMethod].days}
                  </span>
                </dt>
                <dd>
                  {shipping === 0 ? <span className="text-brass"><T k="store.checkoutform.complimentary">Complimentary</T></span> : formatPrice(shipping)}
                </dd>
              </div>
            </dl>

            <hr className="rule-deco my-5" />
            <div className="flex items-baseline justify-between">
              <span className="label"><T k="store.checkoutform.total">Total</T></span>
              <span className="font-display text-2xl">{formatPrice(total)}</span>
            </div>

            {unavailable.length > 0 && (
              <p className="mt-5 border border-clay/40 bg-clay/5 px-4 py-3 text-sm text-clay">
                <T k="store.checkoutform.remove-3">Remove</T> {unavailable.length === 1 ? "the item" : "the items"} <T k="store.checkoutform.marked-above-before-checking-out">marked above before
                checking out.</T>
              </p>
            )}

            {error && (
              <p className="mt-5 border border-clay/40 bg-clay/5 px-4 py-3 text-sm text-clay">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || unavailable.length > 0 || !priced}
              className="btn-ink label mt-6 flex w-full items-center justify-center gap-2.5 py-4"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={2} />
              {submitting
                ? "Please wait…"
                : method === "COD"
                  ? "Place Order"
                  : `Pay ${formatPrice(total)}`}
            </button>

            <p className="mt-4 text-center text-xs leading-relaxed text-ink-muted">
              <T k="store.checkoutform.by-placing-this-order-you-agree">By placing this order you agree to our</T>{" "}
              <Link href="/terms" className="underline hover:text-ink">
                <T k="store.checkoutform.terms">Terms</T>
              </Link>{" "}
              <T k="store.checkoutform.and">and</T>{" "}
              <Link href="/privacy" className="underline hover:text-ink">
                <T k="store.checkoutform.privacy-policy">Privacy Policy</T>
              </Link>
              .
            </p>
          </div>
        </aside>
      </form>
    </>
  );
}

function Field({
  name,
  label,
  ...props
}: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label text-ink-muted">{label}</span>
      <input name={name} className="field mt-1.5" {...props} />
    </label>
  );
}

function PaymentOption({
  icon: Icon,
  title,
  note,
  checked,
  onChange,
}: {
  icon: React.ElementType;
  title: string;
  note: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 border p-5 transition-colors ${
        checked ? "border-ink bg-paper-raised" : "border-line hover:border-ink-muted"
      }`}
    >
      <input type="radio" name="payment" checked={checked} onChange={onChange} className="sr-only" />
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          checked ? "border-brass" : "border-line"
        }`}
      >
        {checked && <span className="h-2 w-2 rounded-full bg-brass" />}
      </span>
      <Icon className="h-5 w-5 shrink-0 text-ink-soft" strokeWidth={1.3} />
      <span className="min-w-0">
        <span className="label block">{title}</span>
        <span className="mt-1 block text-xs text-ink-muted">{note}</span>
      </span>
    </label>
  );
}
