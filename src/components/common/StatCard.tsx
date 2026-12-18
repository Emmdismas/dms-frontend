import React from 'react';

export type CardThemeVariant =
  | 'emerald'
  | 'blue'
  | 'indigo'
  | 'rose'
  | 'amber'
  | 'purple'
  | 'teal'
  | 'slate'
  | 'cyan';

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  valueUnit?: string;
  icon?: string;
  variant?: CardThemeVariant;
  customGradient?: string;
  customIconClass?: string;
  customValueClass?: string;
  subtitle?: React.ReactNode;
  bottomLeft?: React.ReactNode;
  bottomRight?: React.ReactNode;
  footer?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  isActive?: boolean;
  children?: React.ReactNode;
}

const variantStyles: Record<
  CardThemeVariant,
  {
    gradient: string;
    iconBg: string;
    valueColor: string;
  }
> = {
  emerald: {
    gradient: 'from-emerald-500 to-teal-600',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/50',
    valueColor: 'text-[#006948] dark:text-emerald-400',
  },
  teal: {
    gradient: 'from-teal-500 to-emerald-500',
    iconBg: 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 border-teal-200/60 dark:border-teal-800/50',
    valueColor: 'text-teal-600 dark:text-teal-400',
  },
  blue: {
    gradient: 'from-blue-500 to-indigo-600',
    iconBg: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/60 dark:border-blue-800/50',
    valueColor: 'text-blue-600 dark:text-blue-400',
  },
  indigo: {
    gradient: 'from-blue-500 to-indigo-600',
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/60 dark:border-indigo-800/50',
    valueColor: 'text-indigo-600 dark:text-indigo-400',
  },
  rose: {
    gradient: 'from-rose-500 to-red-600',
    iconBg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200/60 dark:border-rose-800/50',
    valueColor: 'text-rose-600 dark:text-rose-400',
  },
  amber: {
    gradient: 'from-amber-500 to-yellow-600',
    iconBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200/60 dark:border-amber-800/50',
    valueColor: 'text-amber-600 dark:text-amber-400',
  },
  purple: {
    gradient: 'from-purple-500 to-indigo-600',
    iconBg: 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border-purple-200/60 dark:border-purple-800/50',
    valueColor: 'text-purple-600 dark:text-purple-400',
  },
  slate: {
    gradient: 'from-slate-500 to-slate-700',
    iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    valueColor: 'text-slate-900 dark:text-white',
  },
  cyan: {
    gradient: 'from-teal-500 to-cyan-600',
    iconBg: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 border-cyan-200/60 dark:border-cyan-800/50',
    valueColor: 'text-cyan-600 dark:text-cyan-400',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  valueUnit,
  icon,
  variant = 'slate',
  customGradient,
  customIconClass,
  customValueClass,
  subtitle,
  bottomLeft,
  bottomRight,
  footer,
  onClick,
  className = '',
  isActive,
  children,
}) => {
  const v = variantStyles[variant] || variantStyles.slate;
  const gradientClass = customGradient || v.gradient;
  const isClickable = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border transition-all duration-200 group flex flex-col justify-between ${
        isActive === true
          ? 'border-2 border-emerald-600 ring-2 ring-emerald-500/20 shadow-md'
          : 'border-slate-200/90 dark:border-slate-800 shadow-xs'
      } ${
        isClickable
          ? 'hover:shadow-md hover:-translate-y-0.5 cursor-pointer active:scale-[0.99]'
          : ''
      } ${className}`}
    >
      {/* 1. Signature Accent Gradient Top Line ("Kimstari kwa Juu") */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${gradientClass} opacity-80`}
      />

      {/* 2. Top Header & Primary Metric */}
      <div>
        <div className="flex items-center justify-between gap-1 mb-2">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
            {title}
          </span>
          {icon && (
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 group-hover:scale-105 transition-transform ${
                customIconClass || v.iconBg
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {icon}
              </span>
            </div>
          )}
        </div>

        {/* Metric Value */}
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className={`text-xl sm:text-2xl font-extrabold tracking-tight font-sans truncate ${
              customValueClass || v.valueColor
            }`}
          >
            {value}
          </span>
          {valueUnit && (
            <span className="text-xs font-semibold text-slate-400">
              {valueUnit}
            </span>
          )}
        </div>

        {subtitle && (
          <div className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 block truncate">
            {subtitle}
          </div>
        )}
      </div>

      {children}

      {/* 3. Bottom Row / Divider Footer */}
      {(footer || bottomLeft || bottomRight) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
          {footer ? (
            footer
          ) : (
            <>
              <div className="truncate min-w-0">{bottomLeft}</div>
              <div className="shrink-0">{bottomRight}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
