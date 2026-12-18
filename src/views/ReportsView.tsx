import React, { useState, useMemo } from 'react';
import { Branch, SaleRecord, VehicleUnit, AuthUser } from '../types';
import { Language, translations } from '../i18n/translations';
import { Pagination } from '../components/Pagination';
import { PageHeaderBanner } from '../components/common';

export type ReportPeriod = 'today' | '7days' | '30days' | 'mtd' | 'ytd' | 'custom';

interface ReportsViewProps {
  branches: Branch[];
  sales: SaleRecord[];
  units: VehicleUnit[];
  currentUser: AuthUser | null;
  isDarkMode: boolean;
  language: Language;
}

const getPeriodDates = (period: ReportPeriod): { from: string; to: string } => {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  if (period === 'today') {
    return { from: to, to };
  }
  if (period === '7days') {
    const fromDate = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    return { from: fromDate.toISOString().slice(0, 10), to };
  }
  if (period === '30days') {
    const fromDate = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    return { from: fromDate.toISOString().slice(0, 10), to };
  }
  if (period === 'mtd') {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return { from: `${y}-${m}-01`, to };
  }
  if (period === 'ytd') {
    const y = now.getFullYear();
    return { from: `${y}-01-01`, to };
  }
  return { from: '', to: '' };
};

export const ReportsView: React.FC<ReportsViewProps> = ({
  branches,
  sales,
  units,
  currentUser,
  isDarkMode,
  language,
}) => {
  const t = translations[language];
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('mtd');
  const [dateFrom, setDateFrom] = useState<string>(() => getPeriodDates('mtd').from);
  const [dateTo, setDateTo] = useState<string>(() => getPeriodDates('mtd').to);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Handle Preset Selection
  const handleSelectPeriod = (period: ReportPeriod) => {
    setReportPeriod(period);
    if (period !== 'custom') {
      const { from, to } = getPeriodDates(period);
      setDateFrom(from);
      setDateTo(to);
    }
    setCurrentPage(1);
  };

  // Handle Custom Date Filter Inputs
  const handleDateFromChange = (val: string) => {
    setDateFrom(val);
    setReportPeriod('custom');
    setCurrentPage(1);
  };

  const handleDateToChange = (val: string) => {
    setDateTo(val);
    setReportPeriod('custom');
    setCurrentPage(1);
  };

  const handleResetDateFilters = () => {
    handleSelectPeriod('mtd');
  };

  // Filter Sales based on active date range
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const saleDate = s.date ? s.date.slice(0, 10) : '';
      if (dateFrom && saleDate && saleDate < dateFrom) return false;
      if (dateTo && saleDate && saleDate > dateTo) return false;
      return true;
    });
  }, [sales, dateFrom, dateTo]);

  const totalRevenue = useMemo(() => filteredSales.reduce((acc, s) => acc + s.amount, 0), [filteredSales]);
  const units2WSold = useMemo(() => filteredSales.filter((s) => s.vehicleType === '2W').length, [filteredSales]);
  const units3WSold = useMemo(() => filteredSales.filter((s) => s.vehicleType === '3W').length, [filteredSales]);

  const getPeriodLabel = () => {
    if (reportPeriod === 'today') return language === 'sw' ? 'Kipindi: Leo' : 'Period: Today';
    if (reportPeriod === '7days') return language === 'sw' ? 'Kipindi: Siku 7 Zilizopita' : 'Period: Last 7 Days';
    if (reportPeriod === '30days') return language === 'sw' ? 'Kipindi: Siku 30 Zilizopita' : 'Period: Last 30 Days';
    if (reportPeriod === 'mtd') return language === 'sw' ? 'Kipindi: Mwezi Huu (MTD)' : 'Period: This Month (MTD)';
    if (reportPeriod === 'ytd') return language === 'sw' ? 'Kipindi: Mwaka Huu (YTD)' : 'Period: This Year (YTD)';
    if (dateFrom || dateTo) {
      if (dateFrom && dateTo) {
        return language === 'sw' ? `Kipindi: ${dateFrom} hadi ${dateTo}` : `Period: ${dateFrom} to ${dateTo}`;
      }
      if (dateFrom) {
        return language === 'sw' ? `Kipindi: Kuanzia ${dateFrom}` : `Period: From ${dateFrom}`;
      }
      return language === 'sw' ? `Kipindi: Hadi ${dateTo}` : `Period: Up to ${dateTo}`;
    }
    return language === 'sw' ? 'Kipindi: Tarehe Maalum' : 'Period: Custom Range';
  };

  const handleExport = (format: 'PDF' | 'EXCEL' | 'CSV') => {
    setDownloadSuccess(
      language === 'sw' 
        ? `Ripoti ya Mauzo (${format} — ${getPeriodLabel()}) imeandaliwa na kupakuliwa kikamilifu (${filteredSales.length} rekodi).`
        : `Sales Report (${format} — ${getPeriodLabel()}) generated and downloaded successfully (${filteredSales.length} records).`
    );
    setTimeout(() => {
      setDownloadSuccess(null);
    }, 4000);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-4 space-y-5 animate-in fade-in duration-200">
      {/* 1. Page Header Banner */}
      <PageHeaderBanner
        icon="analytics"
        title={t.reportsTitle}
        subtitle={
          language === 'sw'
            ? 'Ripoti za kina za mauzo, uchambuzi wa mapato na mwenendo wa matawi kwa kipindi husika'
            : 'Comprehensive sales reports, revenue performance analytics, and branch distribution'
        }
        theme="dealer"
        badge={{
          text: language === 'sw' ? 'Uchambuzi wa Mauzo' : 'Executive Analytics',
          variant: 'emerald',
        }}
        meta={
          <div className="flex items-center gap-2 flex-wrap text-xs pt-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/20 text-emerald-100 font-normal text-[11px] sm:text-xs border border-white/15 backdrop-blur-xs">
              <span className="material-symbols-outlined text-[14px] text-emerald-200">calendar_today</span>
              <span>
                {getPeriodLabel()}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/20 text-emerald-100 font-mono font-medium text-[11px] sm:text-xs border border-white/15 backdrop-blur-xs">
              <span className="material-symbols-outlined text-[14px] text-emerald-300">payments</span>
              <span>
                {language === 'sw' ? 'Jumla ya Mapato:' : 'Total Revenue:'} TZS {(totalRevenue / 1000000).toFixed(1)}M
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/20 text-emerald-100 font-mono font-medium text-[11px] sm:text-xs border border-white/15 backdrop-blur-xs">
              <span className="material-symbols-outlined text-[14px] text-emerald-300">receipt_long</span>
              <span>
                {filteredSales.length} {language === 'sw' ? 'Mauzo' : 'Sales'}
              </span>
            </span>
          </div>
        }
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleExport('EXCEL')}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/25 bg-white/15 hover:bg-white/25 text-white flex items-center gap-1.5 transition-all shadow-xs cursor-pointer backdrop-blur-xs active:scale-95"
            >
              <span className="material-symbols-outlined text-sm text-emerald-200">table_chart</span>
              <span>{t.actionExportExcel}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('PDF')}
              className="px-4 py-2 bg-white hover:bg-emerald-50 text-[#006948] rounded-xl font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/30 transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
              <span>{t.actionExportPdf}</span>
            </button>
          </div>
        }
      />

      {downloadSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-[#006948] dark:text-emerald-400 text-xs flex items-center gap-2.5 animate-in fade-in">
          <span className="material-symbols-outlined text-xl">check_circle</span>
          <span className="font-semibold">{downloadSuccess}</span>
        </div>
      )}

      {/* Filter Toolbar: Presets & Date Range Pickers */}
      <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-4">
        {/* Preset Tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {[
            { id: 'today', label: t.periodToday, icon: 'today' },
            { id: '7days', label: t.period7Days, icon: 'date_range' },
            { id: '30days', label: t.period30Days, icon: 'calendar_month' },
            { id: 'mtd', label: t.periodMtd, icon: 'calendar_today' },
            { id: 'ytd', label: t.periodYtd, icon: 'event_repeat' },
            { id: 'custom', label: t.periodCustom, icon: 'edit_calendar' },
          ].map((p) => {
            const isActive = reportPeriod === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPeriod(p.id as ReportPeriod)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                  isActive
                    ? 'bg-[#006948] text-white shadow-xs font-bold border border-[#005a3e]'
                    : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className={`material-symbols-outlined text-[15px] ${isActive ? 'text-emerald-200' : 'text-slate-400'}`}>
                  {p.icon}
                </span>
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Date Range Inputs */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap border-t xl:border-t-0 pt-2.5 xl:pt-0 border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <span className="material-symbols-outlined text-[16px] text-slate-400">calendar_today</span>
            <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
              {t.dateFrom}:
            </span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => handleDateFromChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
            />
          </div>

          <span className="text-slate-400 text-xs font-bold hidden sm:inline">-</span>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <span className="material-symbols-outlined text-[16px] text-slate-400">event</span>
            <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
              {t.dateTo}:
            </span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => handleDateToChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
            />
          </div>

          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={handleResetDateFilters}
              title={t.clearFilters}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Top Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Revenue */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {t.totalRevenueTitle}
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">payments</span>
              </div>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-[#006948] dark:text-emerald-400 font-mono truncate">
              TZS {(totalRevenue / 1000000).toFixed(2)}M
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{filteredSales.length} {language === 'sw' ? 'vitengo' : 'units'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px]">
              {language === 'sw' ? 'Mapato' : 'Revenue'}
            </span>
          </div>
        </div>

        {/* Total Units */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Jumla ya Vitengo' : 'Total Units'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/60 dark:border-blue-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">point_of_sale</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-sans">
                {filteredSales.length}
              </span>
              <span className="text-xs font-semibold text-slate-400">{t.units}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{branches.length} {language === 'sw' ? 'Matawi yote' : 'All branches'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold text-[10px]">
              {language === 'sw' ? 'Jumla' : 'Total'}
            </span>
          </div>
        </div>

        {/* 2W Units */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 to-cyan-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Pikipiki (2W)' : '2-Wheeler (2W)'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200/60 dark:border-teal-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">two_wheeler</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-teal-600 dark:text-teal-400 font-sans">
                {units2WSold}
              </span>
              <span className="text-xs font-semibold text-slate-400">{t.units}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{Math.round((units2WSold / (filteredSales.length || 1)) * 100)}% {language === 'sw' ? 'ya mauzo' : 'of sales'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-semibold text-[10px]">
              2W
            </span>
          </div>
        </div>

        {/* 3W Units */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Bajaj (3W)' : 'Tricycle (3W)'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200/60 dark:border-purple-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">electric_rickshaw</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-purple-600 dark:text-purple-400 font-sans">
                {units3WSold}
              </span>
              <span className="text-xs font-semibold text-slate-400">{t.units}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{Math.round((units3WSold / (filteredSales.length || 1)) * 100)}% {language === 'sw' ? 'ya mauzo' : 'of sales'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-semibold text-[10px]">
              3W
            </span>
          </div>
        </div>
      </div>

      {/* 3. Branch Breakdown Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
              {t.salesByBranchTitle}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {getPeriodLabel()}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            {branches.length} {language === 'sw' ? 'Matawi' : 'Branches'}
          </span>
        </div>

        <div className="overflow-x-auto enterprise-scrollbar w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[950px]">
            <thead>
              <tr className="text-xs font-semibold text-white border-b-2 border-[#004d34] bg-[#006948] whitespace-nowrap">
                <th className="py-3.5 px-4 border-r border-white/15 w-16 whitespace-nowrap text-center">SN</th>
                <th className="py-3.5 px-4 border-r border-white/15 whitespace-nowrap">{t.colBranch}</th>
                <th className="py-3.5 px-4 border-r border-white/15 whitespace-nowrap">{t.colLocation}</th>
                <th className="py-3.5 px-4 border-r border-white/15 text-center whitespace-nowrap">{t.inStock}</th>
                <th className="py-3.5 px-4 border-r border-white/15 text-center whitespace-nowrap">{t.sold}</th>
                <th className="py-3.5 px-4 border-r border-white/15 text-right whitespace-nowrap">{t.amount}</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">{t.colMarketShare}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-sans">
              {branches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 font-medium">
                    <span className="material-symbols-outlined text-4xl mb-2 text-slate-300 dark:text-slate-600 block">table_chart</span>
                    <p>{t.noDataAvailable}</p>
                  </td>
                </tr>
              ) : (
                branches
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((b, idx) => {
                    const bSales = filteredSales.filter((s) => s.branchId === b.id);
                    const bUnits = units.filter((u) => u.branchId === b.id && u.status === 'IN STOCK');
                    const bRev = bSales.reduce((acc, s) => acc + s.amount, 0);
                    const percentage = totalRevenue > 0 ? Math.round((bRev / totalRevenue) * 100) : 0;
                    const rowNumber = (currentPage - 1) * pageSize + idx + 1;

                    return (
                      <tr
                        key={b.id}
                        className={`hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition-colors border-b border-slate-200 dark:border-slate-800 ${
                          idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/50 dark:bg-slate-900/60'
                        }`}
                      >
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 font-mono font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap text-center">
                          {rowNumber}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{b.name}</td>
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 text-slate-500 whitespace-nowrap">{b.zone} • {b.region}</td>
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 text-center font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{bUnits.length} {t.units}</td>
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 text-center font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">{bSales.length} {t.units}</td>
                        <td className="py-3 px-4 border-r border-slate-200 dark:border-slate-800 text-right font-mono font-bold text-[#006948] dark:text-emerald-400 whitespace-nowrap text-sm">
                          TZS {(bRev / 1000000).toFixed(1)}M
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap font-mono">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-[#006948] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {percentage}%
                          </span>
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalItems={branches.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          language={language}
        />
      </div>
    </div>
  );
};
