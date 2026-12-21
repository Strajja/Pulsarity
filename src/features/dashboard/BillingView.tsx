import React from 'react';
import { PLANS } from '../../data/catalog';
import { useApp } from '../../store/AppContext';

export const BillingView: React.FC = () => {
  const { user, setUser, notify, requireNonDemo } = useApp();
  const currentPlan = PLANS.find((p) => p.id === (user?.planId || 'pro')) ?? PLANS[1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Billing &amp; Plan</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Current plan: <span className="font-semibold text-[var(--text-primary)]">{currentPlan.name}</span> · {user?.billingCycle || 'monthly'} billing.
        </p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {PLANS.map((plan) => {
          const isCurrent = user?.planId === plan.id;
          return (
            <div
              key={plan.id}
              className="rounded-lg border p-5 flex flex-col justify-between gap-4 bg-[var(--bg-surface)]"
              style={{ borderColor: isCurrent ? 'var(--pulsarity-accent)' : 'var(--border-hairline)' }}
            >
              <div>
                <div className="text-sm font-bold">{plan.name}</div>
                <div className="text-2xl font-mono font-bold mt-2 tabular-nums">
                  ${plan.annualPrice}
                  <span className="text-xs font-sans font-normal text-[var(--text-subtle)]"> / mo</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-2">{plan.tagline}</p>
                <ul className="text-[11px] text-[var(--text-muted)] mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
                  <li>{plan.projects}</li>
                  <li>{plan.exports}</li>
                  <li>{plan.customApiSlots}</li>
                  <li>{plan.assetStorage}</li>
                  <li>{plan.gitSync}</li>
                </ul>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => {
                  if (!requireNonDemo('changing subscription plans')) return;
                  if (user) {
                    setUser({ ...user, planId: plan.id });
                    notify('Plan updated', `Switched to ${plan.name} (preview simulation).`, 'success');
                  }
                }}
                className="w-full py-2 text-xs font-semibold rounded-md disabled:opacity-60"
                style={
                  isCurrent
                    ? { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }
                    : { backgroundColor: 'var(--pulsarity-accent)', color: '#fff' }
                }
              >
                {isCurrent ? 'Current Plan' : `Switch to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] text-xs font-semibold">Invoice History (Simulated)</div>
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-2 font-semibold">Invoice</th>
              <th className="px-4 py-2 font-semibold">Date</th>
              <th className="px-4 py-2 font-semibold">Plan</th>
              <th className="px-4 py-2 font-semibold text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] tabular-nums">
            <tr><td className="px-4 py-2.5 font-mono">INV-2026-012</td><td className="px-4 py-2.5 text-[var(--text-muted)]">Dec 01, 2026</td><td className="px-4 py-2.5">{currentPlan.name}</td><td className="px-4 py-2.5 text-right">${currentPlan.annualPrice}.00</td></tr>
            <tr><td className="px-4 py-2.5 font-mono">INV-2026-011</td><td className="px-4 py-2.5 text-[var(--text-muted)]">Nov 01, 2026</td><td className="px-4 py-2.5">{currentPlan.name}</td><td className="px-4 py-2.5 text-right">${currentPlan.annualPrice}.00</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
