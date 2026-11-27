import React from 'react';
import { ScanSearch } from 'lucide-react';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-[#EFE2D3] rounded-2xl p-8 sm:p-10 text-center max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-[#FFF1E3] text-[#C86406] flex items-center justify-center mx-auto mb-4">
        <ScanSearch className="w-6 h-6" />
      </div>
      <h3 className="font-display text-lg font-bold text-[#242424]">{title}</h3>
      <p className="text-sm text-[#777777] mt-2 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
