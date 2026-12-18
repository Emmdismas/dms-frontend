import React, { useMemo, useState } from 'react';
import { Branch, Dealer, SaleRecord } from '../../types';
import { Language } from '../../i18n/translations';

export type ChartTimeRange = 'today' | 'this_week' | 'this_month' | 'all_time';

interface SalesChartsSectionProps {
  relevantSales: SaleRecord[];
  filteredSales: SaleRecord[];
  dealers: Dealer[];
  branches: Branch[];
  timeRange: ChartTimeRange;
  onTimeRangeChange: (range: ChartTimeRange) => void;
  isSuperAdmin: boolean;
  selectedDealerCode: string;
  onSelectDealer?: (dealerCode: string) => void;
  language: Language;
}

const formatCompactTZS = (amount: number): string => {
  if (amount >= 1_000_000_000) return `TZS ${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `TZS ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `TZS ${(amount / 1_000).toFixed(0)}K`;
  return `TZS ${amount.toLocaleString()}`;
};

const formatAxisTZS = (amount: number): string => {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}K`;
  return `${amount}`;
};

export const SalesChartsSection: React.FC<SalesChartsSectionProps> = ({
  relevantSales,
  filteredSales,
  dealers,
  branches,
  timeRange,
  onTimeRangeChange,
  isSuperAdmin,
  selectedDealerCode,
  onSelectDealer,
  language,
}) => {
  const [metricMode, setMetricMode] = useState<'revenue' | 'units'>('revenue');
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const periodOptions: { id: ChartTimeRange; label: string }[] = [
    { id: 'today', label: language === 'sw' ? 'Leo' : 'Today' },
    { id: 'this_week', label: language === 'sw' ? 'Wiki Hii' : 'This Week' },
    { id: 'this_month', label: language === 'sw' ? 'Mwezi Huu' : 'This Month' },
    { id: 'all_time', label: language === 'sw' ? 'Muda Wote' : 'All Time' },
  ];

  // 1. Entity Breakdown Data (Dealers for Super Admin, Branches otherwise)
  const entitySalesData = useMemo(() => {
    const showDealers = isSuperAdmin && dealers.length > 0;

    if (showDealers) {
      const rows = dealers.map((d) => {
        const dBranches = branches.filter((b) => b.dealerCode === d.code);
        const dSales = filteredSales.filter(
          (s) => s.dealerCode === d.code || dBranches.some((b) => b.id === s.branchId)
        );
        const revenue = dSales.reduce((sum, s) => sum + (s.amountPaid ?? s.amount), 0);
        const units2W = dSales.filter((s) => s.vehicleType === '2W').length;
        const units3W = dSales.filter((s) => s.vehicleType === '3W').length;
        return {
          id: d.id,
          code: d.code,
          name: d.name,
          subtitle: `${dBranches.length} ${language === 'sw' ? 'Matawi' : 'Branches'}`,
          revenue,
          units: dSales.length,
          units2W,
          units3W,
        };
      });
      return rows.sort((a, b) =>
        metricMode === 'revenue' ? b.revenue - a.revenue : b.units - a.units
      );
    }

    const rows = branches.map((b) => {
      const bSales = filteredSales.filter((s) => s.branchId === b.id);
      const revenue = bSales.reduce((sum, s) => sum + (s.amountPaid ?? s.amount), 0);
      const units2W = bSales.filter((s) => s.vehicleType === '2W').length;
      const units3W = bSales.filter((s) => s.vehicleType === '3W').length;
      return {
        id: b.id,
        code: b.code,
        name: b.name,
        subtitle: b.zone || b.region,
        revenue,
        units: bSales.length,
        units2W,
        units3W,
      };
    });
    return rows.sort((a, b) =>
      metricMode === 'revenue' ? b.revenue - a.revenue : b.units - a.units
    );
  }, [isSuperAdmin, dealers, branches, filteredSales, metricMode, language]);

  const maxEntityValue = useMemo(() => {
    const vals = entitySalesData.map((r) => (metricMode === 'revenue' ? r.revenue : r.units));
    return Math.max(1, ...vals);
  }, [entitySalesData, metricMode]);

  const totalEntityRevenue = useMemo(
    () => entitySalesData.reduce((acc, r) => acc + r.revenue, 0),
    [entitySalesData]
  );

  // 2. Sales Trend Over Time Data
  const trendData = useMemo(() => {
    // Group by month for all_time, or by date for day/week/month
    const source = timeRange === 'today' ? relevantSales : filteredSales;
    const map = new Map<string, { label: string; fullDate: string; revenue: number; units: number; units2W: number; units3W: number }>();

    source.forEach((s) => {
      const rawDate = s.date || '';
      if (!rawDate) return;
      const key = timeRange === 'all_time' ? rawDate.slice(0, 7) : rawDate.slice(0, 10);
      const existing = map.get(key) || {
        label: timeRange === 'all_time' ? key : key.slice(5), // MM-DD or YYYY-MM
        fullDate: key,
        revenue: 0,
        units: 0,
        units2W: 0,
        units3W: 0,
      };
      existing.revenue += s.amountPaid ?? s.amount;
      existing.units += 1;
      if (s.vehicleType === '2W') existing.units2W += 1;
      if (s.vehicleType === '3W') existing.units3W += 1;
      map.set(key, existing);
    });

    const sorted = Array.from(map.values()).sort((a, b) => a.fullDate.localeCompare(b.fullDate));
    // If today/week has many historical days in relevantSales, show last 7 active days for readability
    if (timeRange === 'today' && sorted.length > 7) {
      return sorted.slice(-7);
    }
    if (sorted.length > 12) {
      return sorted.slice(-12);
    }
    return sorted;
  }, [relevantSales, filteredSales, timeRange]);

  const periodTotalRevenue = useMemo(
    () => filteredSales.reduce((acc, s) => acc + (s.amountPaid ?? s.amount), 0),
    [filteredSales]
  );
  const period2W = useMemo(
    () => filteredSales.filter((s) => s.vehicleType === '2W').length,
    [filteredSales]
  );
  const period3W = useMemo(
    () => filteredSales.filter((s) => s.vehicleType === '3W').length,
    [filteredSales]
  );

  // SVG dimensions for Trend Chart
  const svgW = 560;
  const svgH = 220;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxTrendVal = useMemo(() => {
    const vals = trendData.map((d) => (metricMode === 'revenue' ? d.revenue : d.units));
    return Math.max(1, ...vals);
  }, [trendData, metricMode]);

  const trendPoints = useMemo(() => {
    if (trendData.length === 0) return [];
    return trendData.map((d, idx) => {
      const val = metricMode === 'revenue' ? d.revenue : d.units;
      const x =
        trendData.length === 1
          ? padL + plotW / 2
          : padL + (idx / (trendData.length - 1)) * plotW;
      const y = padT + plotH - (val / maxTrendVal) * plotH;
      return { ...d, x, y, val };
    });
  }, [trendData, metricMode, maxTrendVal, plotW, plotH]);

  const linePath = useMemo(() => {
    if (trendPoints.length === 0) return '';
    return trendPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [trendPoints]);

  const areaPath = useMemo(() => {
    if (trendPoints.length === 0) return '';
    const baseY = padT + plotH;
    if (trendPoints.length === 1) {
      const p = trendPoints[0];
      return `M ${(p.x - 24).toFixed(1)} ${baseY} L ${(p.x - 24).toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 24).toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 24).toFixed(1)} ${baseY} Z`;
    }
    const first = trendPoints[0];
    const last = trendPoints[trendPoints.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [trendPoints, linePath, plotH]);

  const activePoint =
    hoveredTrendIdx !== null && trendPoints[hoveredTrendIdx]
      ? trendPoints[hoveredTrendIdx]
      : trendPoints.length > 0
      ? trendPoints[trendPoints.length - 1]
      : null;

  return (
    <div className="space-y-3">
      {/* Section Header + Metric Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#006948] dark:text-emerald-400 flex items-center justify-center border border-emerald-200/70 dark:border-emerald-800/60">
            <span className="material-symbols-outlined text-[18px]">monitoring</span>
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              {language === 'sw' ? 'Takwimu na Grafu za Mauzo' : 'Sales Analytics & Dealer Graphs'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Ulinganisho wa mauzo ya ma-dealer na mwenendo wa mapato kwa kipindi'
                : 'Dealer sales comparison and revenue trend over the selected period'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Metric Switch: Revenue vs Units */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setMetricMode('revenue')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                metricMode === 'revenue'
                  ? 'bg-[#006948] text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'sw' ? 'Mapato (TZS)' : 'Revenue (TZS)'}
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('units')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                metricMode === 'units'
                  ? 'bg-[#006948] text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'sw' ? 'Idadi (Units)' : 'Units Sold'}
            </button>
          </div>

          {/* Quick Period Selector */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {periodOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTimeRangeChange(opt.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  timeRange === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2-Column Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CHART 1: Sales by Dealer (or Branch) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-[#006948] dark:text-emerald-400">
                  bar_chart
                </span>
                {isSuperAdmin && dealers.length > 0
                  ? (language === 'sw' ? 'Mauzo kwa Kila Dealer' : 'Sales by Dealer')
                  : (language === 'sw' ? 'Mauzo kwa Kila Tawi' : 'Sales by Branch')}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {language === 'sw'
                  ? `Jumla ya kipindi: ${formatCompactTZS(totalEntityRevenue)} (${filteredSales.length} vitengo)`
                  : `Period total: ${formatCompactTZS(totalEntityRevenue)} (${filteredSales.length} units)`}
              </p>
            </div>
            {selectedDealerCode !== 'ALL' && onSelectDealer && (
              <button
                type="button"
                onClick={() => onSelectDealer('ALL')}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                {language === 'sw' ? 'Onyesha Wote' : 'Show All'}
              </button>
            )}
          </div>

          {entitySalesData.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <span className="material-symbols-outlined text-3xl mb-1 block">bar_chart</span>
              <p className="text-xs font-medium">
                {language === 'sw' ? 'Hakuna data ya mauzo kwa kipindi hiki.' : 'No sales data for this period.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {entitySalesData.map((item, idx) => {
                const value = metricMode === 'revenue' ? item.revenue : item.units;
                const pct = Math.max(value > 0 ? 6 : 0, Math.round((value / maxEntityValue) * 100));
                const sharePct =
                  totalEntityRevenue > 0
                    ? Math.round((item.revenue / totalEntityRevenue) * 100)
                    : 0;
                const isSelected = selectedDealerCode === item.code;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (isSuperAdmin && onSelectDealer) {
                        onSelectDealer(isSelected ? 'ALL' : item.code);
                      }
                    }}
                    className={`p-2.5 rounded-xl border transition-all ${
                      isSuperAdmin && onSelectDealer ? 'cursor-pointer' : ''
                    } ${
                      isSelected
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-[#006948]'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 dark:bg-slate-700 text-amber-300 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.subtitle} • 2W: {item.units2W} | 3W: {item.units3W}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold font-mono text-[#006948] dark:text-emerald-400">
                          {metricMode === 'revenue'
                            ? formatCompactTZS(item.revenue)
                            : `${item.units} ${language === 'sw' ? 'Vitengo' : 'Units'}`}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {metricMode === 'revenue'
                            ? `${item.units} units (${sharePct}%)`
                            : formatCompactTZS(item.revenue)}
                        </div>
                      </div>
                    </div>

                    {/* Bar */}
                    <div className="w-full h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#006948] via-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CHART 2: Sales Trend Over Time (SVG Area + Line Chart) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-indigo-600 dark:text-indigo-400">
                  show_chart
                </span>
                {language === 'sw' ? 'Mwenendo wa Mauzo' : 'Sales Trend Over Time'}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {activePoint
                  ? `${activePoint.fullDate}: ${formatCompactTZS(activePoint.revenue)} • ${activePoint.units} ${language === 'sw' ? 'vitengo' : 'units'}`
                  : language === 'sw'
                  ? 'Hakuna mauzo bado'
                  : 'No sales recorded yet'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-mono font-bold text-[10px] border border-teal-200/60 dark:border-teal-800/60">
                2W: {period2W}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[10px] border border-indigo-200/60 dark:border-indigo-800/60">
                3W: {period3W}
              </span>
            </div>
          </div>

          {trendPoints.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <span className="material-symbols-outlined text-3xl mb-1 block">show_chart</span>
              <p className="text-xs font-medium">
                {language === 'sw'
                  ? 'Hakuna mwenendo wa mauzo kwa kipindi hiki.'
                  : 'No sales trend data for this period.'}
              </p>
            </div>
          ) : (
            <div className="w-full">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-[210px] overflow-visible select-none"
                role="img"
                aria-label="Sales trend chart"
              >
                <defs>
                  <linearGradient id="salesTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#006948" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#006948" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y-Axis Labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padT + plotH - ratio * plotH;
                  const labelVal = Math.round(maxTrendVal * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgW - padR}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-800"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                      >
                        {metricMode === 'revenue' ? formatAxisTZS(labelVal) : labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                <path d={areaPath} fill="url(#salesTrendFill)" />

                {/* Line */}
                {trendPoints.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#006948"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points & X-Axis Labels */}
                {trendPoints.map((pt, idx) => {
                  const isHovered = hoveredTrendIdx === idx;
                  return (
                    <g
                      key={pt.fullDate}
                      onMouseEnter={() => setHoveredTrendIdx(idx)}
                      onMouseLeave={() => setHoveredTrendIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 6 : 4}
                        className="fill-white dark:fill-slate-900 stroke-[#006948] dark:stroke-emerald-400 transition-all"
                        strokeWidth={isHovered ? 3 : 2.5}
                      />
                      <text
                        x={pt.x}
                        y={svgH - 10}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Bottom Summary Strip */}
              <div className="mt-1 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {language === 'sw' ? 'Jumla ya Kipindi:' : 'Period Total:'}{' '}
                  <strong className="text-slate-900 dark:text-white font-mono">
                    {formatCompactTZS(periodTotalRevenue)}
                  </strong>
                </span>
                <span>
                  {language === 'sw' ? 'Vitengo Vilivyouzwa:' : 'Units Sold:'}{' '}
                  <strong className="text-indigo-600 dark:text-indigo-400 font-mono">
                    {filteredSales.length}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesChartsSection;
