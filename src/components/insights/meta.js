import {
  AlarmClock,
  Crown,
  HeartHandshake,
  Moon,
  UserPlus,
  Users,
} from 'lucide-react';

export const RISK_META = {
  CRITICAL: { label: 'Critical', chip: 'bg-destructive/10 text-destructive', bar: 'bg-destructive' },
  HIGH: { label: 'High', chip: 'bg-amber-500/10 text-amber-500', bar: 'bg-amber-500' },
  MEDIUM: { label: 'Medium', chip: 'bg-primary/10 text-primary', bar: 'bg-primary' },
  LOW: { label: 'Low', chip: 'bg-emerald-500/10 text-emerald-500', bar: 'bg-emerald-500' },
};

export const riskMeta = (risk) => RISK_META[risk] || RISK_META.LOW;

const SEGMENT_META = {
  VIP: { chip: 'bg-violet-500/10 text-violet-500', bar: 'bg-violet-500', icon: Crown, hint: 'Reward with early access and priority service.' },
  Loyal: { chip: 'bg-emerald-500/10 text-emerald-500', bar: 'bg-emerald-500', icon: HeartHandshake, hint: 'Upsell bundles and referral perks.' },
  New: { chip: 'bg-blue-500/10 text-blue-500', bar: 'bg-blue-500', icon: UserPlus, hint: 'Nudge a second purchase within 21 days.' },
  Regular: { chip: 'bg-muted text-muted-foreground', bar: 'bg-muted-foreground/60', icon: Users, hint: 'Push loyalty signup to lift frequency.' },
  'At Risk': { chip: 'bg-amber-500/10 text-amber-500', bar: 'bg-amber-500', icon: AlarmClock, hint: 'Send a win-back offer before they lapse.' },
  Dormant: { chip: 'bg-destructive/10 text-destructive', bar: 'bg-destructive/70', icon: Moon, hint: 'Reactivate with a one-time deep discount.' },
};

export const segmentMeta = (name) => SEGMENT_META[name] || SEGMENT_META.Regular;
