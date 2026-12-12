import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { OrderStatusPill } from "@/components/account/OrderStatusPill";
import { T } from "@/components/edit/T";

export default async function AccountPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [orderCount, addressCount, recent] = await Promise.all([
    db.order.count({ where: { userId } }),
    db.address.count({ where: { userId } }),
    db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        createdAt: true,
        items: { select: { id: true }, take: 1 },
        _count: { select: { items: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-12">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="border border-line bg-paper-raised p-7">
          <dt className="label text-ink-muted"><T k="page.account.orders-placed">Orders placed</T></dt>
          <dd className="display mt-3 text-4xl">{orderCount}</dd>
        </div>
        <div className="border border-line bg-paper-raised p-7">
          <dt className="label text-ink-muted"><T k="page.account.saved-addresses">Saved addresses</T></dt>
          <dd className="display mt-3 text-4xl">{addressCount}</dd>
        </div>
      </dl>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="label-lg"><T k="page.account.recent-orders">Recent Orders</T></h2>
          {orderCount > 0 && (
            <Link href="/account/orders" className="label link-rule text-ink-muted">
              <T k="page.account.view-all">View all →</T>
            </Link>
          )}
        </div>
        <hr className="rule-deco mt-4 mb-6" />

        {recent.length === 0 ? (
          <div className="border border-line bg-paper-raised px-7 py-14 text-center">
            <p className="display text-2xl"><T k="page.account.no-orders-yet">No orders yet</T></p>
            <p className="mt-2.5 text-sm text-ink-soft">
              <T k="page.account.when-you-buy-your-first-pair">When you buy your first pair, it&rsquo;ll show up here.</T>
            </p>
            <Link href="/shop" className="btn-ink label mt-7 inline-block px-9 py-3.5">
              <T k="page.account.browse-frames">Browse Frames</T>
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {recent.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders#${order.orderNumber}`}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 transition-colors hover:text-brass"
                >
                  <div>
                    <p className="font-display text-lg">{order.orderNumber}</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {order.createdAt.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {order._count.items} <T k="page.account.item">item</T>{order._count.items === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-5">
                    <OrderStatusPill status={order.status} />
                    <span className="text-sm">{formatPrice(order.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
