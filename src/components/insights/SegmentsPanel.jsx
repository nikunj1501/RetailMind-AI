import { useState } from 'react';
import { Users } from 'lucide-react';
import { cn } from '../../utils/utils';
import { fmtCompactINR, fmtINR, fmtNum } from '../../utils/insights';
import {
  Badge,
  EmptyState,
  MeterBar,
  PanelCard,
  PanelLoading,
  StatChip,
  StatRow,
  Td,
  Th,
} from './shared';
import { segmentMeta } from './meta';

const SEGMENT_ORDER = ['VIP', 'Loyal', 'New', 'Regular', 'At Risk', 'Dormant'];

function RfmPills({ scores }) {
  if (!scores) return null;
  return (
    <div className="inline-flex items-center gap-1">
      {[
        { key: 'R', value: scores.R, title: 'Recency score' },
        { key: 'F', value: scores.F, title: 'Frequency score' },
        { key: 'M', value: scores.M, title: 'Monetary score' },
      ].map((s) => (
        <span
          key={s.key}
          title={`${s.title}: ${s.value}/5`}
          className={cn(
            'w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center',
            s.value >= 4 ? 'bg-primary/15 text-primary' : s.value >= 3 ? 'bg-muted text-foreground' : 'bg-muted text-muted-foreground'
          )}
        >
          {s.value}
        </span>
      ))}
    </div>
  );
}

export default function SegmentsPanel({ data, loading }) {
  const [filter, setFilter] = useState('ALL');

  if (!data) {
    return (
      <PanelCard title="Customer Segments" icon={Users}>
        <PanelLoading label="Running RFM segmentation…" />
      </PanelCard>
    );
  }

  const customers = data?.customers || [];
  const segmentEntries = Object.entries(data?.segments || {})
    .sort((a, b) => SEGMENT_ORDER.indexOf(a[0]) - SEGMENT_ORDER.indexOf(b[0]))
    .filter(([, s]) => s.count > 0);
  const totalRevenue = segmentEntries.reduce((sum, [, s]) => sum + (s.totalRevenue || 0), 0);
  const topSegment = segmentEntries.slice().sort((a, b) => b[1].totalRevenue - a[1].totalRevenue)[0];

  const visible = (filter === 'ALL' ? customers : customers.filter((c) => c.segment === filter))
    .slice()
    .sort((a, b) => (b.monetary || 0) - (a.monetary || 0));

  if (!customers.length) {
    return (
      <PanelCard title="Customer Segments" icon={Users}>
        <EmptyState
          icon={Users}
          title={data?.message || 'No customer purchase history yet'}
          hint="Segments are built from RFM scoring — customers need at least one recorded sale to appear here."
        />
      </PanelCard>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StatRow>
        <StatChip label="Customers" value={fmtNum(data?.customersCount ?? customers.length)} />
        <StatChip label="Segments" value={fmtNum(segmentEntries.length)} />
        <StatChip label="Revenue tracked" value={fmtCompactINR(totalRevenue)} />
        <StatChip label="Clusters used" value={fmtNum(data?.clustersUsed)} />
        <StatChip label="Top segment" value={topSegment ? topSegment[0] : '—'} tone="text-primary" />
      </StatRow>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {segmentEntries.map(([name, seg]) => {
          const meta = segmentMeta(name);
          const Icon = meta.icon;
          const share = totalRevenue > 0 ? Math.round(((seg.totalRevenue || 0) / totalRevenue) * 100) : 0;
          return (
            <div key={name} className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', meta.chip)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{name}</p>
                    <p className="text-[10px] text-muted-foreground">{fmtNum(seg.count)} customers</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-muted-foreground shrink-0">{share}%</span>
              </div>

              <div>
                <p className="text-lg font-bold text-foreground">{fmtCompactINR(seg.totalRevenue)}</p>
                <MeterBar pct={share} barClass={meta.bar} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <p className="text-muted-foreground">Avg recency</p>
                  <p className="font-bold text-foreground">{fmtNum(seg.avgRecency)}d</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Avg orders</p>
                  <p className="font-bold text-foreground">{seg.avgFrequency ?? 0}</p>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed pt-2 border-t border-border">
                {meta.hint}
              </p>
            </div>
          );
        })}
      </div>

      <PanelCard
        title="Customer detail"
        subtitle="RFM-scored buyers, highest spend first"
        icon={Users}
        action={
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {['ALL', ...segmentEntries.map(([name]) => name)].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setFilter(name)}
                className={cn(
                  'text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors cursor-pointer',
                  filter === name
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                {name === 'ALL' ? 'All' : name}
              </button>
            ))}
          </div>
        }
      >
        <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-50 pointer-events-none')}>
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="border-b border-border">
                <Th>Customer</Th>
                <Th>Segment</Th>
                <Th>RFM</Th>
                <Th>Last order</Th>
                <Th className="text-right">Orders</Th>
                <Th className="text-right">Spend</Th>
                <Th className="text-right">Avg order</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => {
                const meta = segmentMeta(c.segment);
                return (
                  <tr
                    key={c.customerId}
                    className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors"
                  >
                    <Td>
                      <p className="font-semibold text-foreground leading-tight">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {c.phone}
                        {c.membership ? ` · ${c.membership}` : ''}
                      </p>
                    </Td>
                    <Td>
                      <Badge tone={meta.chip}>{c.segment}</Badge>
                    </Td>
                    <Td>
                      <RfmPills scores={c.scores} />
                    </Td>
                    <Td>
                      <p className="text-foreground font-semibold">{fmtNum(c.recencyDays)}d ago</p>
                      {c.lastOrderDate && (
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(c.lastOrderDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </p>
                      )}
                    </Td>
                    <Td className="text-right font-semibold text-foreground">{fmtNum(c.frequency)}</Td>
                    <Td className="text-right font-bold text-foreground">{fmtINR(c.monetary)}</Td>
                    <Td className="text-right text-muted-foreground">{fmtINR(c.avgOrderValue)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && (
          <p className="text-xs text-muted-foreground py-6 text-center">No customers in this segment.</p>
        )}
      </PanelCard>
    </div>
  );
}
