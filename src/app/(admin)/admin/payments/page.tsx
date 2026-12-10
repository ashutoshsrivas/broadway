import { razorpayAdminView } from "@/lib/razorpay";
import { PaymentSettings } from "@/components/admin/PaymentSettings";

export const dynamic = "force-dynamic";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const view = await razorpayAdminView();

  return (
    <div className="max-w-2xl">
      <h1 className="display text-3xl">Payments</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Whether the shop can take cards and UPI, and the keys it uses to do it.
        Cash on Delivery is always available and is not affected by anything here.
      </p>

      <div className="mt-8">
        <PaymentSettings view={view} />
      </div>
    </div>
  );
}
