import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '../../utils/utils';

const STEPS = [
  { id: 'ordered', label: 'Ordered' },
  { id: 'acknowledged', label: 'Acknowledged' },
  { id: 'intransit', label: 'In Transit' },
  { id: 'received', label: 'Received & GRN' },
];

// The PO status enum carries legacy and uppercase variants of the same stages.
const STATUS_ALIASES = {
  draft: 'ordered',
  pendingapproval: 'ordered',
  approved: 'ordered',
  senttosupplier: 'ordered',
  dispatched: 'intransit',
  transit: 'intransit',
};

export default function TimelineProgress({ currentStatus, isCancelled }) {
  const normalize = (s) => String(s || '').toLowerCase().replace(/[\s_-]+/g, '');
  
  const currentStatusNormalized = normalize(currentStatus);
  const isCancelledState = currentStatusNormalized === 'cancelled' || isCancelled;

  const stepKey = STATUS_ALIASES[currentStatusNormalized] || currentStatusNormalized;
  let currentIndex = STEPS.findIndex((s) => s.id === stepKey);
  if (currentIndex === -1) currentIndex = 0; // Default to Ordered if unknown
  if (stepKey === 'received') currentIndex = 3;

  return (
    <div className="flex items-center w-full max-w-[200px] gap-1 relative mt-2 mb-1">
      {STEPS.map((step, idx) => {
        const isCompleted = idx < currentIndex;
        const isCurrent = idx === currentIndex;
        const isFuture = idx > currentIndex;

        return (
          <React.Fragment key={step.id}>
            {/* Step Node */}
            <div className="relative flex flex-col items-center group">
              <div
                className={cn(
                  "w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold z-10 transition-colors duration-500",
                  isCompleted ? "bg-emerald-500 text-white" : 
                  isCurrent && !isCancelledState ? "bg-primary text-primary-foreground ring-2 ring-primary/20 animate-pulse-subtle" : 
                  isCancelledState ? "bg-red-500/20 text-red-500" :
                  "bg-muted-foreground/20 text-transparent"
                )}
              >
                {isCompleted && <Check className="w-2.5 h-2.5" />}
              </div>
              
              {/* Tooltip on hover */}
              <div className="absolute -bottom-6 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-[9px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded shadow-sm z-20 pointer-events-none">
                {step.label}
              </div>
            </div>

            {/* Connecting Line */}
            {idx < STEPS.length - 1 && (
              <div className="flex-1 h-[2px] bg-muted-foreground/10 relative overflow-hidden rounded-full">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: isCompleted || (isCurrent && !isCancelledState) ? 1 : 0 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: idx * 0.1 }}
                  className={cn(
                    "absolute inset-0 origin-left",
                    isCompleted ? "bg-emerald-500" : 
                    isCurrent && !isCancelledState ? "bg-primary/50" : 
                    "bg-transparent"
                  )}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
