import React from 'react';
import { ShieldAlert, ArrowRight, LayoutDashboard, CreditCard } from 'lucide-react';

export default function AccessRestricted({ role = 'Staff', onNavigate }) {
  return (
    <div className="h-full min-h-[70vh] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500 shadow-xl">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 animate-ping opacity-75" />
      </div>

      <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-3.5 py-1.5 rounded-full border border-amber-500/25 mb-4">
        Access Restricted • {role} Privileges
      </span>

      <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight max-w-lg">
        Administrator Clearance Required
      </h2>

      <p className="text-sm text-muted-foreground mt-3 max-w-md leading-relaxed">
        Your account role (<strong className="text-foreground">{role}</strong>) is restricted to{' '}
        <strong className="text-foreground">Core System</strong> (Products, Categories, Inventory, Sales & POS, Customers) and{' '}
        <strong className="text-foreground">System & Platform</strong> (Analytics, Notifications, Settings).
      </p>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-md">
        <button
          onClick={() => onNavigate && onNavigate('billing')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-md cursor-pointer"
        >
          <CreditCard className="w-4 h-4" />
          <span>Go to Sales & POS Terminal</span>
        </button>
        <button
          onClick={() => onNavigate && onNavigate('dashboard')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs border border-border transition-all cursor-pointer"
        >
          <LayoutDashboard className="w-4 h-4 text-muted-foreground" />
          <span>Return to Dashboard</span>
        </button>
      </div>

      <p className="text-[11px] text-muted-foreground/70 font-mono mt-8">
        Need full platform access? Contact your system administrator to elevate your account role.
      </p>
    </div>
  );
}
