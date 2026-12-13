"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { formatPrice, discountPct } from "@/lib/utils";
import { shippingFor } from "@/lib/shipping";
import { useHydrated } from "@/lib/use-hydrated";
import { useCartPricing } from "@/lib/use-cart-pricing";
import { T } from "@/components/edit/T";

export function CartView() {
  const { items, updateQuantity, removeItem } = useCartStore();
  const { priced, stale } = useCartPricing();
  const lineFor = (variantId: string) => priced?.lines.find((l) => l.variantId === variantId);
  // The bag comes out of localStorage, so nothing cart-shaped can be rendered
  // until the client has hydrated without causing a mismatch.
  const hydrated = useHydrated();
  if (!hydrated) return <div className="h-64" />;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <ShoppingBag className="h-12 w-12 text-line" strokeWidth={1} />
        <p className="display mt-7 text-3xl"><T k="store.cartview.your-bag-is-empty">Your bag is empty</T></p>
        <p className="mt-3 max-w-sm text-sm text-ink-soft">
          <T k="store.cartview.nothing-chosen-yet-the-right-frame">Nothing chosen yet. The right frame is somewhere in the collection.</T>
        </p>
        <Link href="/shop" className="btn-ink label mt-9 px-10 py-4">
          <T k="store.cartview.browse-frames">Browse Frames</T>
        </Link>
      </div>
    );
  }

  // Every figure below is the server's, so the cart total matches the order.
  const subtotal = priced?.subtotal ?? 0;
  const savings =
    priced?.lines
      .filter((l) => l.available)
      .reduce((sum, l) => sum + Math.max(0, l.mrp - l.unitPrice) * l.quantity, 0) ?? 0;
  const shipping = priced?.shipping ?? shippingFor(subtotal);

  return (
    <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
      <ul className="divide-y divide-line border-t border-line">
        {items.map((item) => {
          const line = lineFor(item.variantId);
          const save = line ? discountPct(line.mrp, line.unitPrice) : 0;
          return (
            <li key={item.variantId} className="flex gap-5 py-6">
              <Link
                href={`/product/${item.slug}`}
                className="h-28 w-32 shrink-0 overflow-hidden bg-paper-sunk sm:h-32 sm:w-40"
              >
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    {item.brand && <p className="label text-ink-muted">{item.brand}</p>}
                    <Link
                      href={`/product/${item.slug}`}
                      className="mt-1.5 block font-display text-lg leading-snug hover:text-brass"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs text-ink-muted">
                      {item.colorName}
                      {item.lensOption && <> · {item.lensOption}</>}
                    </p>
                  </div>

                  <button
                    onClick={() => removeItem(item.variantId)}
                    className="shrink-0 p-1 text-ink-muted transition-colors hover:text-clay"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>

                <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-4">
                  <div className="flex items-center border border-line">
                    <button
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      className="p-2.5 text-ink-soft transition-colors hover:text-brass"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3 w-3" strokeWidth={2} />
                    </button>
                    <span className="w-9 text-center text-sm tabular-nums">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      className="p-2.5 text-ink-soft transition-colors hover:text-brass disabled:opacity-30"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3 w-3" strokeWidth={2} />
                    </button>
                  </div>

                  <div className={`text-right ${stale ? "opacity-50" : ""}`}>
                    {line && !line.available ? (
                      <p className="label text-clay">{line.issue}</p>
                    ) : (
                      <>
                        <p className={`font-medium ${save > 0 ? "text-clay" : ""}`}>
                          {line ? formatPrice(line.totalPrice) : "…"}
                        </p>
                        {save > 0 && line && (
                          <p className="text-xs text-ink-muted line-through">
                            {formatPrice(line.mrp * line.quantity)}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Summary */}
      <aside className="lg:sticky lg:top-[124px] lg:self-start">
        <div className="border border-line bg-paper-raised p-7">
          <h2 className="label-lg"><T k="store.cartview.order-summary">Order Summary</T></h2>
          <hr className="rule-deco my-5" />

          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft"><T k="store.cartview.subtotal">Subtotal</T></dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-clay">
                <dt><T k="store.cartview.you-save">You save</T></dt>
                <dd>−{formatPrice(savings)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-soft"><T k="store.cartview.shipping">Shipping</T></dt>
              <dd>
                {shipping === 0 ? (
                  <span className="text-brass"><T k="store.cartview.complimentary">Complimentary</T></span>
                ) : (
                  formatPrice(shipping)
                )}
              </dd>
            </div>
          </dl>

          {/* Standard delivery is free on every order, so the only thing
              shipping can cost now is the express surcharge -- and a line
              telling someone to spend more to avoid a charge they chose
              would be nonsense. */}
          {shipping > 0 && (
            <p className="mt-4 border-t border-line pt-4 text-xs text-ink-muted">
              <T k="store.cartview.express-delivery-standard-is-free">
                That is the express surcharge. Standard delivery is free.
              </T>
            </p>
          )}

          <hr className="rule-deco my-5" />
          <div className="flex items-baseline justify-between">
            <span className="label"><T k="store.cartview.total">Total</T></span>
            <span className="font-display text-2xl">{formatPrice(subtotal + shipping)}</span>
          </div>

          <Link href="/checkout" className="btn-ink label mt-7 flex w-full justify-center py-4">
            <T k="store.cartview.proceed-to-checkout">Proceed to Checkout</T>
          </Link>
          <Link href="/shop" className="label mt-4 block text-center text-ink-muted link-rule">
            <T k="store.cartview.continue-shopping">Continue shopping</T>
          </Link>
        </div>
      </aside>
    </div>
  );
}
