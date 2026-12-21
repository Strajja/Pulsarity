import React from 'react';
import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../store/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-14 right-4 left-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-[90] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-lg text-[var(--text-primary)]"
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--pulsarity-accent)' }} />
          )}
          {toast.variant === 'warning' && (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
          )}
          {toast.variant === 'error' && (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" />
          )}
          {toast.variant === 'info' && (
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-[var(--text-muted)]" />
          )}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold leading-snug">{toast.title}</div>
            {toast.description && (
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{toast.description}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[var(--text-subtle)] hover:text-[var(--text-primary)] p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const ConfirmDialog: React.FC = () => {
  const { confirmState, closeConfirm } = useApp();
  if (!confirmState?.open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <h3 id="confirm-title" className="text-base font-semibold text-[var(--text-primary)]">
          {confirmState.title}
        </h3>
        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
          {confirmState.description}
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={closeConfirm}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:opacity-90"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              confirmState.onConfirm();
              closeConfirm();
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md text-white ${
              confirmState.destructive ? 'bg-rose-600 hover:bg-rose-700' : ''
            }`}
            style={
              confirmState.destructive
                ? undefined
                : { backgroundColor: 'var(--pulsarity-accent)' }
            }
          >
            {confirmState.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const DemoUpgradeModal: React.FC = () => {
  const { demoGateReason, closeDemoGate, signOut } = useApp();
  if (!demoGateReason) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-gate-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <h3 id="demo-gate-title" className="text-base font-semibold text-[var(--text-primary)]">
          Account required for this action
        </h3>
        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
          You are exploring Pulsarity in Demo Mode. Sign up or choose a plan to unlock{' '}
          <span className="font-semibold text-[var(--text-primary)]">{demoGateReason}</span>, persistent
          cloud libraries, Git synchronization, and full framework exports.
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={closeDemoGate}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          >
            Continue Exploring
          </button>
          <button
            type="button"
            onClick={() => {
              closeDemoGate();
              signOut();
            }}
            className="px-4 py-2 text-xs font-semibold rounded-md text-white"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            Create Account / Choose Plan
          </button>
        </div>
      </div>
    </div>
  );
};
