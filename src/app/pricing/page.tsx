const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    features: [
      "Security score & grade",
      "Severity breakdown",
      "1 finding preview",
      "Unlimited scans",
    ],
    cta: "Scan now",
    href: "/",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/month",
    features: [
      "Full findings report",
      "Copy-paste AI fixes",
      "Weekly monitoring",
      "Email alerts on changes",
      "Scan history",
    ],
    cta: "Coming soon",
    href: "#",
    highlighted: true,
  },
  {
    name: "Audit",
    price: "$99",
    period: "one-time",
    features: [
      "Deep manual review",
      "Branded PDF report",
      "Priority support",
      "Agency white-label option",
    ],
    cta: "Coming soon",
    href: "#",
    highlighted: false,
  },
];

export default function PricingPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-3">Simple pricing</h1>
        <p className="text-zinc-500">
          Start free. Upgrade when you&apos;re ready to ship.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-2xl border p-6 flex flex-col ${
              plan.highlighted
                ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-1 ring-emerald-500"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
            }`}
          >
            <h2 className="font-semibold text-lg">{plan.name}</h2>
            <div className="mt-3 mb-6">
              <span className="text-3xl font-bold">{plan.price}</span>
              <span className="text-zinc-500 text-sm ml-1">{plan.period}</span>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              {plan.features.map((f) => (
                <li key={f} className="text-sm text-zinc-600 dark:text-zinc-400 flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  {f}
                </li>
              ))}
            </ul>
            <a
              href={plan.href}
              className={`block text-center py-2.5 rounded-lg font-medium transition-colors ${
                plan.highlighted
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              {plan.cta}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
