import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface StatPill {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  color?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'sky' | 'indigo' | 'slate';
}

export interface PageBannerProps {
  badge?: string;
  badgeDotColor?: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  iconGradient?: string;
  stats?: StatPill[];
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export default function PageBanner({
  badge,
  badgeDotColor = 'bg-emerald-400',
  title,
  description,
  icon: Icon,
  iconGradient = 'from-blue-600 via-indigo-600 to-blue-500',
  stats = [],
  actions,
  children,
  className = '',
}: PageBannerProps) {
  const getStatColorClasses = (color: StatPill['color'] = 'blue') => {
    switch (color) {
      case 'emerald':
        return 'bg-emerald-500/10 border-emerald-400/20 text-emerald-300';
      case 'amber':
        return 'bg-amber-500/10 border-amber-400/20 text-amber-300';
      case 'rose':
        return 'bg-rose-500/10 border-rose-400/20 text-rose-300';
      case 'purple':
        return 'bg-purple-500/10 border-purple-400/20 text-purple-300';
      case 'sky':
        return 'bg-sky-500/10 border-sky-400/20 text-sky-300';
      case 'indigo':
        return 'bg-indigo-500/10 border-indigo-400/20 text-indigo-300';
      case 'slate':
        return 'bg-slate-700/40 border-slate-600/40 text-slate-300';
      case 'blue':
      default:
        return 'bg-blue-500/10 border-blue-400/20 text-blue-300';
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 md:p-7 text-white shadow-xl border border-slate-800 ${className}`}
    >
      {/* Decorative ambient glow background */}
      <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent pointer-events-none" />
      <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-10 -top-10 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Badge, Icon, Title, Description */}
        <div className="space-y-3 max-w-3xl">
          {badge && (
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-[11px] font-semibold tracking-wide uppercase">
              <span className={`w-2 h-2 rounded-full ${badgeDotColor} animate-pulse`} />
              <span>{badge}</span>
            </div>
          )}

          <div className="flex items-start space-x-3.5">
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${iconGradient} flex items-center justify-center shadow-lg shadow-blue-500/20 ring-1 ring-white/10 shrink-0 mt-0.5`}
            >
              <Icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">
                {title}
              </h1>
            </div>
          </div>

          {/* Quick Metrics / Stats Pills */}
          {stats.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {stats.map((stat, idx) => {
                const StatIcon = stat.icon;
                const colorCls = getStatColorClasses(stat.color);
                return (
                  <div
                    key={idx}
                    className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold backdrop-blur-xs transition-all ${colorCls}`}
                  >
                    {StatIcon && <StatIcon className="w-3.5 h-3.5 shrink-0" />}
                    <span className="text-slate-300 text-[11px] font-normal">{stat.label}:</span>
                    <span className="font-bold text-white tracking-tight">{stat.value}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Action Area */}
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-center">
            {actions}
          </div>
        )}
      </div>

      {/* Optional Extra Bottom Content (e.g., SubTabs) */}
      {children && <div className="relative z-10 mt-6 pt-5 border-t border-slate-800/80">{children}</div>}
    </div>
  );
}

