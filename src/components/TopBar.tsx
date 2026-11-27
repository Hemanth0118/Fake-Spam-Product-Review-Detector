import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { NavSection } from './Sidebar';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  detector: 'Review Detector',
  analysis: 'NLP Analysis',
  history: 'Analysis History',
};

export function TopBar({
  activeSection,
  onOpenMobileMenu,
  onQuickAnalyze,
}: {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onQuickAnalyze: () => void;
}) {
  return (
    <header className="bg-white border-b border-[#EFE2D3] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-[#242424] hover:bg-[#FFF1E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#777777] hidden sm:inline whitespace-nowrap">
            SPAM REVIEW DETECTOR
          </span>
          <span className="text-[#D2C2B0] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-[#242424] truncate">
            {SECTION_TITLES[activeSection]}
          </span>
        </div>
      </div>

      {activeSection !== 'detector' && (
        <button
          type="button"
          onClick={onQuickAnalyze}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F28C28]"
        >
          <Plus className="w-4 h-4" />
          <span>Analyze New Review</span>
        </button>
      )}
    </header>
  );
}
