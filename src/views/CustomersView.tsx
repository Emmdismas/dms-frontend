import React, { useState, useMemo } from 'react';
import { Customer, Branch, AuthUser } from '../types';
import { Language, translations } from '../i18n/translations';
import {
  PageHeaderBanner,
  DataTable,
  ColumnDef,
  SelectBox,
} from '../components/common';

interface CustomersViewProps {
  customers: Customer[];
  branches: Branch[];
  currentUser: AuthUser | null;
  onOpenAddCustomerModal: () => void;
  isDarkMode: boolean;
  searchQuery: string;
  language: Language;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  branches,
  currentUser: _currentUser,
  onOpenAddCustomerModal,
  searchQuery,
  language,
}) => {
  const t = translations[language];
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (selectedBranchId !== 'ALL' && c.branchId !== selectedBranchId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = c.name.toLowerCase().includes(q);
        const matchPhone = c.phone.includes(q);
        const matchLoc = c.location.toLowerCase().includes(q);
        return matchName || matchPhone || matchLoc;
      }
      return true;
    });
  }, [customers, selectedBranchId, searchQuery]);

  const totalUnitsBought = customers.reduce((acc, c) => acc + c.totalPurchases, 0);
  const activeBranchCustomers = filteredCustomers.length;

  const handleResetFilters = () => {
    setSelectedBranchId('ALL');
  };

  const customerColumns: ColumnDef<Customer>[] = [
    {
      header: '#',
      width: '45px',
      cell: (_c, idx) => (
        <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
          {idx + 1}
        </span>
      ),
    },
    {
      header: t.colCustomerName,
      accessor: 'name',
      sortable: true,
      cell: (c) => (
        <span className="font-bold text-slate-900 dark:text-white text-xs">
          {c.name}
        </span>
      ),
    },
    {
      header: language === 'sw' ? 'Nambari ya Simu' : 'Phone Number',
      accessor: 'phone',
      cell: (c) => (
        <a
          href={`tel:${c.phone}`}
          className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {c.phone}
        </a>
      ),
    },
    {
      header: t.colLocation,
      accessor: 'location',
      sortable: true,
      cell: (c) => (
        <span className="text-xs text-slate-700 dark:text-slate-300">
          {c.location}
        </span>
      ),
    },
    {
      header: t.colRegisteredBranch,
      sortable: true,
      cell: (c) => {
        const branch = branches.find((b) => b.id === c.branchId);
        return (
          <span className="font-medium text-slate-800 dark:text-slate-200 text-xs">
            {branch?.name || 'Kariakoo'}
          </span>
        );
      },
    },
    {
      header: t.colPurchasedUnits,
      accessor: 'totalPurchases',
      align: 'center',
      sortable: true,
      cell: (c) => (
        <span className="px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 text-xs font-mono">
          {c.totalPurchases} {t.units}
        </span>
      ),
    },
    {
      header: t.colLastPurchase,
      accessor: 'lastPurchaseDate',
      align: 'right',
      sortable: true,
      cell: (c) => (
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {c.lastPurchaseDate}
        </span>
      ),
    },
  ];

  const customerFilters = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <SelectBox
        label={language === 'sw' ? 'Tawi Lililosajili Mteja' : 'Registered Branch'}
        icon="storefront"
        size="sm"
        value={selectedBranchId}
        onChange={(e) => setSelectedBranchId(e.target.value)}
      >
        <option value="ALL">{t.allBranches}</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </SelectBox>
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* 1. Page Header Banner */}
      <PageHeaderBanner
        title={t.customersTitle}
        subtitle={
          language === 'sw'
            ? 'Daftari la wateja wote na historia ya manunuzi ya vyombo'
            : 'Customer registry, contact records, and fleet purchase history'
        }
        icon="contacts"
        actions={
          <button
            type="button"
            onClick={onOpenAddCustomerModal}
            className="px-4 py-2 bg-white hover:bg-emerald-50 text-[#006948] rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            <span>{t.actionAddCustomer}</span>
          </button>
        }
      />

      {/* 2. Responsive KPI Cards (Strict Rule 10: 2 cards per row on mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* Card 1: Registered Customers */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-500 to-slate-700 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Wateja Waliosajiliwa' : 'Registered Customers'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">groups</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-sans">
                {customers.length}
              </span>
              <span className="text-xs font-semibold text-slate-400">{language === 'sw' ? 'wateja' : 'clients'}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="truncate">{language === 'sw' ? 'Kwenye mfumo' : 'In registry'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px] border border-slate-200 dark:border-slate-700">CRM</span>
          </div>
        </div>

        {/* Card 2: Units Purchased */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Vyombo Vilivyonunuliwa' : 'Units Purchased'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">two_wheeler</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-sans">
                {totalUnitsBought}
              </span>
              <span className="text-xs font-semibold text-slate-400">{t.units}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400">
            <span className="truncate">{language === 'sw' ? 'Zimekabidhiwa' : 'Delivered'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 font-bold text-[10px] border border-emerald-200/50 dark:border-emerald-900">100%</span>
          </div>
        </div>

        {/* Card 3: Filtered Customers */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Wateja Waliochujwa' : 'Filtered Customers'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/60 dark:border-blue-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">filter_alt</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 font-sans">
                {activeBranchCustomers}
              </span>
              <span className="text-xs font-semibold text-slate-400">{language === 'sw' ? 'wateja' : 'in view'}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-blue-500 dark:text-blue-400">
            <span className="truncate">{language === 'sw' ? 'Mtazamo wa sasa' : 'Current scope'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold text-[10px] border border-blue-200/50 dark:border-blue-900">FILTER</span>
          </div>
        </div>

        {/* Card 4: Avg per Customer */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-600 opacity-80" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {language === 'sw' ? 'Wastani kwa Mteja' : 'Avg per Customer'}
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200/60 dark:border-purple-800/50 shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[18px]">pie_chart</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-purple-600 dark:text-purple-400 font-sans">
                {customers.length > 0 ? (totalUnitsBought / customers.length).toFixed(1) : 0}
              </span>
              <span className="text-xs font-semibold text-slate-400">{t.units}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-purple-500 dark:text-purple-400">
            <span className="truncate">{language === 'sw' ? 'Vyombo kwa kila mteja' : 'Units per client'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 font-bold text-[10px] border border-purple-200/50 dark:border-purple-900">RATIO</span>
          </div>
        </div>
      </div>

      {/* 3. Reusable Enterprise DataTable */}
      <DataTable<Customer>
        data={filteredCustomers}
        columns={customerColumns}
        keyExtractor={(c) => c.id}
        language={language}
        title={t.customersTitle}
        searchPlaceholder={
          language === 'sw'
            ? 'Tafuta mteja kwa Jina, Simu, au Eneo...'
            : 'Search customer by Name, Phone, or Location...'
        }
        filterComponent={customerFilters}
        onResetFilters={handleResetFilters}
        exportLabel="Export Excel"
        exportFileName="rekodi-za-wateja"
      />
    </div>
  );
};
