import React from 'react';
import { cn } from '../../utils/utils';
import { Box } from 'lucide-react';

export function EmptyState({ icon: Icon = Box, title = "No data found", description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8 text-center min-h-[300px] border border-border border-dashed rounded-xl bg-card/50", className)}>
      <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center mb-4 text-muted-foreground">
        <Icon className="w-6 h-6 opacity-60" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      {description && <p className="text-sm text-muted-foreground max-w-sm mb-4 leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}
