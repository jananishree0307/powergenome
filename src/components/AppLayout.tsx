import React, { useState } from 'react';
import {
  LayoutDashboard,
  Home,
  ReceiptIndianRupee,
  Cpu,
  Lightbulb,
  Bell,
  SlidersHorizontal,
  History,
  Gauge,
  Menu,
  X,
  Zap,
  Moon,
  Sun,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import type { RouteId } from '../types/energy';

interface NavItem {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'optimize';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'core' },
  { id: 'household', label: 'Household Info', icon: Home, group: 'core' },
  { id: 'prediction', label: 'Bill Prediction', icon: ReceiptIndianRupee, group: 'core' },
  { id: 'appliances', label: 'Appliance Intelligence', icon: Cpu, group: 'core' },
  { id: 'recommendations', label: 'Smart Recommendations', icon: Lightbulb, group: 'optimize' },
  { id: 'alerts', label: 'Smart Alerts', icon: Bell, group: 'optimize' },
  { id: 'simulator', label: 'Savings Simulator', icon: SlidersHorizontal, group: 'optimize' },
  { id: 'history', label: 'Usage History', icon: History, group: 'optimize' },
  { id: 'efficiency', label: 'Efficiency Score', icon: Gauge, group: 'optimize' },
];

const PAGE_TITLES: Record<RouteId, string> = {
  dashboard: 'Dashboard',
  household: 'Household Information',
  prediction: 'Bill Prediction',
  appliances: 'Appliance Intelligence',
  recommendations: 'Smart Recommendations',
  alerts: 'Smart Alerts',
  simulator: 'Energy Savings Simulator',
  history: 'Usage History',
  efficiency: 'Energy Efficiency Score',
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { activeRoute, navigate, prediction, activeAlerts, theme, setTheme } = useEnergy();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const coreItems = NAV_ITEMS.filter((item) => item.group === 'core');
  const optimizeItems = NAV_ITEMS.filter((item) => item.group === 'optimize');
  const alertCount = activeAlerts.length;

  const handleNavClick = (id: RouteId) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.id;
    const showAlertBadge = item.id === 'alerts' && alertCount > 0;

    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => handleNavClick(item.id)}
          className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            isActive
              ? 'bg-emerald-900 dark:bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-[#F6FAF8] dark:hover:bg-slate-800/70 hover:text-emerald-950 dark:hover:text-white'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </span>

          {showAlertBadge && (
            <span
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 text-[11px] font-semibold tabular-nums shrink-0 ${
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300'
              }`}
            >
              {alertCount}
            </span>
          )}
        </button>
      </li>
    );
  };

  const renderThemeSwitch = () => (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0B1210] p-1">
      <button
        type="button"
        onClick={() => setTheme('dark')}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
          theme === 'dark'
            ? 'bg-emerald-700 text-white shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
        <span>Dark</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('light')}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
          theme === 'light'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
        <span>Light</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6FAF8] dark:bg-[#0B1210] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#101916] no-print">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 dark:border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white shrink-0">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-base leading-tight">
              PowerGenome
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Residential Energy Intel
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
          <div>
            <div className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              Overview &amp; Prediction
            </div>
            <ul className="space-y-1">{coreItems.map(renderNavButton)}</ul>
          </div>

          <div className="border-t border-slate-200/80 dark:border-slate-800 pt-5">
            <div className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              Optimization &amp; Tracking
            </div>
            <ul className="space-y-1">{optimizeItems.map(renderNavButton)}</ul>
          </div>
        </nav>

        <div className="border-t border-slate-200/80 dark:border-slate-800 bg-[#F6FAF8]/60 dark:bg-[#0D1512] p-4 space-y-3">
          {renderThemeSwitch()}
          <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <p className="font-medium text-emerald-950 dark:text-emerald-300">
              Understand Your Energy.
            </p>
            <p>Predict Your Bills. Save Smarter.</p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-[#101916] shadow-xl flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white">
                  <Zap className="h-4 w-4" />
                </div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  PowerGenome
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              <div>
                <div className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Overview &amp; Prediction
                </div>
                <ul className="space-y-1">{coreItems.map(renderNavButton)}</ul>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
                <div className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Optimization &amp; Tracking
                </div>
                <ul className="space-y-1">{optimizeItems.map(renderNavButton)}</ul>
              </div>
            </nav>

            <div className="border-t border-slate-200 dark:border-slate-800 p-4">
              {renderThemeSwitch()}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#101916]/95 backdrop-blur-xs px-4 sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden shrink-0 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
                PowerGenome
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate text-base sm:text-lg">
                {PAGE_TITLES[activeRoute]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeRoute !== 'household' && (
              <button
                type="button"
                onClick={() => navigate('household')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{prediction ? 'Update Household Info' : 'Enter Household Info'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex h-14 items-center justify-around border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101916] lg:hidden no-print"
      >
        {coreItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium min-w-[64px] min-h-[44px] cursor-pointer ${
                isActive
                  ? 'text-emerald-900 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  isActive
                    ? 'text-emerald-900 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="truncate max-w-[72px]">
                {item.id === 'household'
                  ? 'Household'
                  : item.id === 'prediction'
                    ? 'Prediction'
                    : item.id === 'appliances'
                      ? 'Appliances'
                      : 'Dashboard'}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
