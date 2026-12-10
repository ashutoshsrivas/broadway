"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SETTING_KEYS } from "@/lib/settings";
import type { RazorpayAdminView } from "@/lib/razorpay";

/**
 * Where the shop turns card payments on.
 *
 * The two secrets are write-only by design: typing a new one replaces it,
 * and nothing ever displays one back. A field that shows a key secret is a
 * key secret on a screen in a shop, over the counter from whoever is standing
 * there, and in any screenshot of that screen sent to anybody.
 */
export function PaymentSettings({ view }: { view: RazorpayAdminView }) {
  const router = useRouter();
  const [keyId, setKeyId] = useState(view.source === "env" ? "" : view.keyId);
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saving, setSaving] = useState(false);

  const locked = view.source === "env";

  const save = async () => {
    const payload: Record<string, string> = {
      [SETTING_KEYS.razorpayKeyId]: keyId.trim(),
    };
    if (keySecret.trim()) payload[SETTING_KEYS.razorpayKeySecret] = keySecret.trim();
    if (webhookSecret.trim())
      payload[SETTING_KEYS.razorpayWebhookSecret] = webhookSecret.trim();

    if (keyId.trim() && !keyId.trim().startsWith("rzp_")) {
      toast.error("A Razorpay key id starts with rzp_test_ or rzp_live_.");
      return;
    }

    setSaving(true);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      toast.error(body?.error ?? "Could not save.");
      return;
    }

    setKeySecret("");
    setWebhookSecret("");
    toast.success("Saved");
    router.refresh();
  };

  const clearAll = async () => {
    if (!confirm("Turn card payments off? Checkout will offer Cash on Delivery only.")) return;
    setSaving(true);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        [SETTING_KEYS.razorpayKeyId]: "",
        [SETTING_KEYS.razorpayKeySecret]: "",
        [SETTING_KEYS.razorpayWebhookSecret]: "",
      }),
    });
    setSaving(false);
    setKeyId("");
    toast.success("Card payments turned off");
    router.refresh();
  };

  return (
    <section className="border border-line bg-paper-raised p-6">
      <h2 className="text-lg font-medium">Card payments (Razorpay)</h2>

      <Status view={view} />

      {locked ? (
        <p className="mt-4 border-l-2 border-brass/60 pl-4 text-sm text-ink-soft">
          These are set on the server, which is the safer place for them, so this
          form is disabled. To manage them here instead, clear the three RAZORPAY
          lines from the server&rsquo;s .env file.
        </p>
      ) : (
        <>
          <div className="mt-6 space-y-5">
            <Field
              label="Key ID"
              hint="From Razorpay → Settings → API Keys. Starts rzp_live_ or rzp_test_. Not a secret: the shopper's browser is given it to open the payment window."
              value={keyId}
              onChange={setKeyId}
              placeholder="rzp_live_…"
            />
            <Field
              label="Key Secret"
              hint={
                view.secretSet
                  ? "Saved and encrypted. Type a new one only to replace it."
                  : "Shown once by Razorpay when you generate the keys."
              }
              value={keySecret}
              onChange={setKeySecret}
              placeholder={view.secretSet ? "•••••••• (leave blank to keep)" : ""}
              secret
            />
            <Field
              label="Webhook Secret"
              hint={
                view.webhookSet
                  ? "Saved and encrypted. Type a new one only to replace it."
                  : "From Razorpay → Settings → Webhooks, after adding the URL below. Without it, an order can be paid for and never recorded."
              }
              value={webhookSecret}
              onChange={setWebhookSecret}
              placeholder={view.webhookSet ? "•••••••• (leave blank to keep)" : ""}
              secret
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={save}
              disabled={saving}
              className="bg-ink px-5 py-2.5 text-sm text-paper disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            {view.source === "admin" && (
              <button
                onClick={clearAll}
                disabled={saving}
                className="border border-line px-5 py-2.5 text-sm disabled:opacity-50"
              >
                Turn card payments off
              </button>
            )}
          </div>
        </>
      )}

      <WebhookHelp />
    </section>
  );
}

function Status({ view }: { view: RazorpayAdminView }) {
  if (view.source === "none") {
    return (
      <Banner tone="off">
        Card payments are <strong>off</strong>. Checkout is offering Cash on Delivery
        only. Fill in the key id and secret below to turn them on.
      </Banner>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <Banner tone={view.mode === "live" ? "live" : "test"}>
        Card payments are <strong>on</strong>, in{" "}
        <strong>{view.mode === "live" ? "LIVE mode — real money" : "test mode"}</strong>
        {view.source === "env" ? ", configured on the server" : ""}.
        {view.keyId ? ` Key ${view.keyId}.` : ""}
      </Banner>
      {!view.webhookSet && (
        <Banner tone="warn">
          No webhook secret. If a customer&rsquo;s phone loses signal just after they
          pay, you keep the money and no order is recorded. Add it below.
        </Banner>
      )}
    </div>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "live" | "test" | "off" | "warn";
  children: React.ReactNode;
}) {
  const style =
    tone === "live"
      ? "border-l-2 border-green-700 bg-green-50 text-green-900"
      : tone === "warn"
        ? "border-l-2 border-amber-600 bg-amber-50 text-amber-900"
        : tone === "test"
          ? "border-l-2 border-blue-600 bg-blue-50 text-blue-900"
          : "border-l-2 border-line bg-paper text-ink-soft";
  return <p className={`mt-4 ${style} px-4 py-3 text-sm`}>{children}</p>;
}

function Field({
  label,
  hint,
  value,
  onChange,
  placeholder,
  secret,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  secret?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        type={secret ? "password" : "text"}
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full border border-line bg-paper px-3 py-2 text-sm"
      />
      <span className="mt-1.5 block text-xs leading-relaxed text-ink-soft">{hint}</span>
    </label>
  );
}

function WebhookHelp() {
  return (
    <div className="mt-8 border-t border-line pt-5">
      <p className="text-sm font-medium">Webhook URL</p>
      <p className="mt-1 text-xs text-ink-soft">
        In Razorpay, go to Settings → Webhooks → Add New Webhook, paste this address
        and tick the <strong>payment.captured</strong> event. Razorpay then shows you
        a webhook secret once — paste it above.
      </p>
      <code className="mt-2 block break-all border border-line bg-paper px-3 py-2 text-xs">
        https://broadwayopticians.com/api/payments/razorpay/webhook
      </code>
    </div>
  );
}
