import { ArrowRight, Link2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { cn } from '../../utils/utils';
import { fmtNum } from '../../utils/insights';
import {
  EmptyState,
  MeterBar,
  PanelCard,
  PanelLoading,
  StatChip,
  StatRow,
} from './shared';

const pct = (v) => `${Math.round((v || 0) * 100)}%`;

export default function BasketPanel({ data, loading, broad, onToggleBroad }) {
  const rules = data?.rules || [];
  const itemsets = (data?.frequentItemsets || []).slice().sort((a, b) => (b.count || 0) - (a.count || 0));
  const maxCount = itemsets[0]?.count || 1;
  const bestLift = rules.reduce((max, r) => Math.max(max, r.lift || 0), 0);
  const avgConfidence = rules.length
    ? rules.reduce((sum, r) => sum + (r.confidence || 0), 0) / rules.length
    : 0;

  const broadButton = (
    <button
      type="button"
      onClick={onToggleBroad}
      title="Relax support and confidence thresholds to surface weaker but rarer pairings"
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
        broad
          ? 'border-primary/30 bg-primary/10 text-primary'
          : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted'
      )}
    >
      <SlidersHorizontal className="w-3.5 h-3.5" />
      Broader match
    </button>
  );

  if (!data) {
    return (
      <PanelCard title="Cross-sell Opportunities" icon={Link2} action={broadButton}>
        <PanelLoading label="Mining transaction baskets…" />
      </PanelCard>
    );
  }

  const insufficient = data?.status === 'INSUFFICIENT_DATA';

  return (
    <div className="flex flex-col gap-4">
      <StatRow>
        <StatChip label="Baskets analysed" value={fmtNum(data?.totalTransactions)} />
        <StatChip label="Frequent items" value={fmtNum(data?.frequentItemsCount ?? itemsets.length)} />
        <StatChip label="Bundle rules" value={fmtNum(rules.length)} tone={rules.length ? 'text-primary' : 'text-muted-foreground'} />
        <StatChip label="Strongest lift" value={bestLift ? `${bestLift}×` : '—'} tone="text-emerald-500" />
        <StatChip label="Avg confidence" value={rules.length ? pct(avgConfidence) : '—'} />
      </StatRow>

      <PanelCard
        title="Bundle opportunities"
        subtitle={
          broad
            ? 'Relaxed thresholds — rarer pairings included'
            : 'Product pairs customers buy together more than chance'
        }
        icon={Link2}
        action={broadButton}
      >
        {insufficient ? (
          <EmptyState
            icon={Link2}
            title={data?.message || 'Not enough baskets yet'}
            hint="Association mining needs at least 3 transactions. Sell a few more multi-item bills and re-run."
          />
        ) : rules.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No strong pairings at these thresholds"
            hint="Products are mostly sold alone. Turn on Broader match to surface weaker pairings worth testing."
            action={
              !broad ? (
                <button
                  type="button"
                  onClick={onToggleBroad}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Try broader match
                </button>
              ) : null
            }
          />
        ) : (
          <div className={cn('grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity', loading && 'opacity-50 pointer-events-none')}>
            {rules.map((rule, i) => (
              <div
                key={`${rule.antecedent[0]}-${rule.consequent[0]}-${i}`}
                className="border border-border rounded-xl p-4 flex flex-col gap-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-bold text-foreground leading-snug">{rule.bundleOfferName}</p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 shrink-0">
                    {rule.lift}× lift
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground truncate">{rule.antecedent.join(', ')}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="font-semibold text-foreground truncate">{rule.consequent.join(', ')}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Confidence</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{pct(rule.confidence)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Support</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{pct(rule.support)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Baskets</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{fmtNum(rule.coOccurrences)}</p>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed">{rule.recommendation}</p>
              </div>
            ))}
          </div>
        )}
      </PanelCard>

      <PanelCard
        title="Most basketed products"
        subtitle="Share of all transactions containing the item"
        icon={Sparkles}
      >
        {itemsets.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No frequent items at these thresholds.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {itemsets.slice(0, 8).map((item) => (
              <div key={item.item} className="flex items-center gap-3">
                <span className="text-xs font-semibold text-foreground w-56 sm:w-72 truncate shrink-0" title={item.item}>
                  {item.item}
                </span>
                <div className="flex-1">
                  <MeterBar pct={((item.count || 0) / maxCount) * 100} />
                </div>
                <span className="text-[11px] font-bold text-muted-foreground w-24 text-right shrink-0">
                  {fmtNum(item.count)} · {pct(item.support)}
                </span>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </div>
  );
}
