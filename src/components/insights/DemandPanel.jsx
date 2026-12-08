import { Package, ShoppingCart, Truck } from 'lucide-react';
import { cn } from '../../utils/utils';
import { fmtCompactINR, fmtNum } from '../../utils/insights';
import {
  Badge,
  EmptyState,
  MeterBar,
  PanelCard,
  PanelLoading,
  SegmentedControl,
  StatChip,
  StatRow,
  Td,
  Th,
} from './shared';
import { riskMeta } from './meta';

const COVER_SCALE = 90;

const HORIZONS = [
  { value: 14, label: '14d' },
  { value: 30, label: '30d' },
  { value: 60, label: '60d' },
  { value: 90, label: '90d' },
];

export default function DemandPanel({ data, loading, horizon, onHorizonChange, onReplenish, replenishing }) {
  const forecasts = data?.forecasts || [];
  const critical = forecasts.filter((f) => f.stockoutRisk === 'CRITICAL').length;
  const watch = forecasts.filter((f) => f.stockoutRisk === 'HIGH' || f.stockoutRisk === 'MEDIUM').length;
  const unitsToReorder = forecasts.reduce((sum, f) => sum + (f.recommendedOrderQty || 0), 0);
  const reorderValue = forecasts.reduce((sum, f) => sum + (f.estimatedProcurementCost || 0), 0);

  const horizonControl = (
    <SegmentedControl
      layoutId="demandHorizonPill"
      options={HORIZONS}
      value={horizon}
      onChange={onHorizonChange}
    />
  );

  if (!data) {
    return (
      <PanelCard title="Demand & Stockout Risk" icon={Package} action={horizonControl}>
        <PanelLoading label="Forecasting product demand…" />
      </PanelCard>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StatRow>
        <StatChip label="Products" value={fmtNum(data?.totalProductsAnalyzed ?? forecasts.length)} />
        <StatChip
          label="Critical risk"
          value={fmtNum(critical)}
          tone={critical ? 'text-destructive' : 'text-emerald-500'}
        />
        <StatChip
          label="Watch list"
          value={fmtNum(watch)}
          tone={watch ? 'text-amber-500' : 'text-emerald-500'}
        />
        <StatChip label="Units to reorder" value={fmtNum(unitsToReorder)} />
        <StatChip label="Reorder value" value={fmtCompactINR(reorderValue)} />
      </StatRow>

      <PanelCard
        title={`Stockout risk — next ${data?.horizonDays || horizon} days`}
        subtitle="Velocity-weighted demand vs stock on hand plus open purchase orders"
        icon={Package}
        action={horizonControl}
      >
        {forecasts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products to forecast"
            hint="Demand forecasts need products in the catalogue and sales recorded against them."
          />
        ) : (
          <>
            <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-50 pointer-events-none')}>
              <table className="w-full min-w-[880px] border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <Th>Product</Th>
                    <Th>Stock</Th>
                    <Th>Forecast demand</Th>
                    <Th className="w-44">Cover</Th>
                    <Th>Risk</Th>
                    <Th className="text-right">Reorder</Th>
                  </tr>
                </thead>
                <tbody>
                  {forecasts.map((f) => {
                    const risk = riskMeta(f.stockoutRisk);
                    const cover = Math.min(f.daysOfInventoryRemaining ?? 0, COVER_SCALE);
                    return (
                      <tr
                        key={f.productId}
                        className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors"
                      >
                        <Td>
                          <p className="font-semibold text-foreground leading-tight">{f.productName}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {f.sku}
                            {f.category ? ` · ${f.category}` : ''}
                          </p>
                        </Td>
                        <Td>
                          <p className="font-bold text-foreground">{fmtNum(f.currentStock)}</p>
                          {f.openPO > 0 && (
                            <p className="text-[10px] text-muted-foreground">+{fmtNum(f.openPO)} on PO</p>
                          )}
                        </Td>
                        <Td>
                          <p className="font-bold text-foreground">
                            {fmtNum(f.forecastQuantity)}{' '}
                            <span className="font-medium text-muted-foreground">units</span>
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            range {fmtNum(f.lowerBound)}–{fmtNum(f.upperBound)} · {f.dailySalesVelocity ?? 0}/day ·{' '}
                            {Math.round((f.confidence || 0) * 100)}% conf
                          </p>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground w-11 shrink-0">
                              {(f.daysOfInventoryRemaining ?? 0) >= 999
                                ? '999+'
                                : `${f.daysOfInventoryRemaining ?? 0}d`}
                            </span>
                            <MeterBar
                              pct={(cover / COVER_SCALE) * 100}
                              barClass={risk.bar}
                              markerPct={((f.leadTimeDays || 0) / COVER_SCALE) * 100}
                            />
                          </div>
                        </Td>
                        <Td>
                          <Badge tone={risk.chip}>{risk.label}</Badge>
                          {f.projectedShortage > 0 && (
                            <p className="text-[10px] font-semibold text-destructive mt-1">
                              short {fmtNum(f.projectedShortage)}
                            </p>
                          )}
                        </Td>
                        <Td className="text-right">
                          {f.recommendedOrderQty > 0 ? (
                            <>
                              <p className="font-bold text-foreground">{fmtNum(f.recommendedOrderQty)} units</p>
                              <p className="text-[10px] text-muted-foreground">
                                {fmtCompactINR(f.estimatedProcurementCost)} · {f.primarySupplierName}
                              </p>
                            </>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">Covered</span>
                          )}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-border">
              <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                Marker is supplier lead time — cover below it means order now.
              </p>
              <button
                onClick={onReplenish}
                disabled={replenishing || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                {replenishing ? 'Creating…' : 'Create draft purchase requests'}
              </button>
            </div>
          </>
        )}
      </PanelCard>
    </div>
  );
}
