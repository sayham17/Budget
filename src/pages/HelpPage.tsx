import { HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'How do I start using MyBudget?',
    a: 'First, set your Monthly Budget on the Home screen. Next, go to Categories to create your own spending categories and assign how much you want to spend in each. Then record every expense as it happens.',
  },
  {
    q: 'Why does MyBudget not create categories automatically?',
    a: 'Everyone spends money differently. Keeping categories 100% under your control ensures your budget matches your real life without clutter.',
  },
  {
    q: 'What is the difference between Monthly Budget and Money Check?',
    a: 'Your Monthly Budget is your planned spending limit for the month. Money Check compares your actual cash/bank balance against your expected balance (Opening Balance + Income − Expenses − Savings Transfers) to help you spot missing or unrecorded transactions.',
  },
  {
    q: 'Do savings contributions count as expenses?',
    a: 'No. Savings contributions are tracked separately under Savings Goals so your spending reports stay accurate, while still reducing your available cash balance in Money Check.',
  },
];

export function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
          Help &amp; Simple Guide
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Plain-language answers to common questions
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
          >
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111827] dark:text-white">{item.q}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
