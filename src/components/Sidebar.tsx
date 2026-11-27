import React from 'react';
import { LayoutDashboard, ScanSearch, BarChart3, History, X } from 'lucide-react';
import { BrandLogo } from '../assets/BrandLogo';

export type NavSection = 'dashboard' | 'detector' | 'analysis' | 'history';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'detector', label: 'Review Detector', icon: ScanSearch },
  { id: 'analysis', label: 'Analysis', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onReturnLanding,
  mobileOpen,
  onCloseMobile,
}: {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onReturnLanding: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#EFE2D3] w-[260px]">
      <div className="px-5 py-5 border-b border-[#F3ECE4] flex items-center justify-between">
        <button
          type="button"
          onClick={onReturnLanding}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] rounded-lg"
        >
          <BrandLogo className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <span className="block font-display text-sm font-bold tracking-tight text-[#242424] whitespace-nowrap">
              SPAM REVIEW
            </span>
            <span className="block font-display text-xs font-semibold text-[#C86406] tracking-wide whitespace-nowrap">
              DETECTOR
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg text-[#777777] hover:bg-[#FFF1E3] hover:text-[#242424]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] ${
                isActive
                  ? 'bg-[#FFF1E3] text-[#B85804] font-semibold'
                  : 'text-[#555555] hover:bg-[#FFF9F3] hover:text-[#242424]'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${
                  isActive ? 'text-[#F28C28]' : 'text-[#777777]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#F3ECE4]">
        <p className="text-xs text-[#777777] leading-relaxed">
          TF-IDF + Linear Classification · Tesseract OCR · SQLite Persistence
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#242424]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
