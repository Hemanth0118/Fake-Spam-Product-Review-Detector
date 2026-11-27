import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Eye,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { apiClient, SavedReviewRecord } from '../services/apiClient';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';

export function HistoryPage({
  refreshToken,
  onOpenSavedResult,
  onOpenSavedAnalysis,
  onDataChanged,
  onGoToDetector,
}: {
  refreshToken: number;
  onOpenSavedResult: (record: SavedReviewRecord) => void;
  onOpenSavedAnalysis: (record: SavedReviewRecord) => void;
  onDataChanged: () => void;
  onGoToDetector: () => void;
}) {
  const [records, setRecords] = useState<SavedReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<
    'all' | 'fake' | 'genuine' | 'uncertain'
  >('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await apiClient.getHistory({
        q: searchQuery.trim() || undefined,
        classification: classificationFilter,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setRecords(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [refreshToken, classificationFilter, fromDate, toDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadHistory();
  };

  const handleDeleteOne = async (id: string) => {
    setBusyId(id);
    try {
      await apiClient.deleteHistoryItem(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReanalyze = async (id: string) => {
    setBusyId(id);
    try {
      const updated = await apiClient.reanalyzeHistoryItem(id);
      setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      onDataChanged();
      onOpenSavedResult(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-analyze review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await apiClient.clearHistory();
      setRecords([]);
      setClearModalOpen(false);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear history.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242424] tracking-tight">
            Review Analysis History
          </h1>
          <p className="text-sm text-[#777777] mt-1">
            Persistent SQLite archive of all analyzed reviews. Open any record to view its saved
            results without re-running the classifier.
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E53935]/40 text-[#E53935] hover:bg-[#E53935]/5 text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-[#EFE2D3] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search review text, ID, product, or source URL..."
                className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] pl-10 pr-4 py-2 text-sm text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Search
            </button>
          </form>

          {/* Classification Segmented Filter */}
          <div className="inline-flex p-1 bg-[#FFF1E3] border border-[#EFE2D3] rounded-xl shrink-0 self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'fake', label: 'Fake' },
                { id: 'genuine', label: 'Genuine' },
                { id: 'uncertain', label: 'Uncertain' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClassificationFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  classificationFilter === tab.id
                    ? 'bg-white text-[#242424] shadow-xs'
                    : 'text-[#777777] hover:text-[#242424]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Date Filter Row */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#555555]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#777777]">
            <Calendar className="w-3.5 h-3.5" />
            Filter by date:
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-lg border border-[#E6D9CB] bg-[#FFF9F3] px-2.5 py-1 text-xs text-[#242424]"
            />
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span>To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-lg border border-[#E6D9CB] bg-[#FFF9F3] px-2.5 py-1 text-xs text-[#242424]"
            />
          </label>
          {(fromDate || toDate || searchQuery || classificationFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setClassificationFilter('all');
                setFromDate('');
                setToDate('');
              }}
              className="text-[#C86406] hover:underline font-medium ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-[#E53935]/8 border border-[#E53935]/30 rounded-xl px-4 py-3 text-xs text-[#B71C1C]">
          {error}
        </div>
      )}

      {/* Records List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-[#EFE2D3] rounded-2xl" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          title="No matching review records"
          description={
            searchQuery || classificationFilter !== 'all' || fromDate || toDate
              ? 'No saved reviews match your current search or date filters.'
              : 'Your analysis history is currently empty. Analyze a text or image review to store it here.'
          }
          actionLabel="Analyze a Review"
          onAction={onGoToDetector}
        />
      ) : (
        <div className="bg-white border border-[#EFE2D3] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFE2D3] bg-[#FFF9F3] text-xs text-[#777777]">
                  <th className="py-3 px-4 font-medium">Review ID</th>
                  <th className="py-3 px-4 font-medium">Review Preview</th>
                  <th className="py-3 px-4 font-medium">Input</th>
                  <th className="py-3 px-4 font-medium">Classification</th>
                  <th className="py-3 px-4 font-medium text-right">Fake / Genuine</th>
                  <th className="py-3 px-4 font-medium">Date & Time</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EDE4] text-sm">
                {records.map((rec) => {
                  const isBusy = busyId === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-[#FFF9F3]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#C86406] whitespace-nowrap">
                        {rec.id}
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <p className="truncate text-[#242424] text-sm">{rec.reviewText}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#555555] whitespace-nowrap">
                        {rec.inputType}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            rec.classification === 'LIKELY FAKE / SPAM'
                              ? 'text-[#E53935]'
                              : rec.classification === 'LIKELY GENUINE / HUMAN'
                                ? 'text-[#269B62]'
                                : 'text-[#C86406]'
                          }
                        >
                          {rec.classification}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="text-[#E53935] font-semibold">{rec.fakeConfidence}%</span>
                        <span className="text-[#777777] mx-1">/</span>
                        <span className="text-[#269B62] font-semibold">
                          {rec.genuineConfidence}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#777777] tabular-nums whitespace-nowrap">
                        {new Date(rec.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs max-w-[150px] truncate">
                        {rec.sourceUrl ? (
                          <a
                            href={rec.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#C86406] hover:underline"
                          >
                            <span className="truncate">{rec.sourceUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-[#777777]">Not provided</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenSavedResult(rec)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFF1E3] hover:bg-[#FFE3C7] text-[#B85804] text-xs font-semibold transition-colors inline-flex items-center gap-1"
                            title="View saved detection result"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Result</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenSavedAnalysis(rec)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#E6D9CB] hover:border-[#F28C28] text-[#242424] text-xs font-medium transition-colors"
                            title="Open saved NLP breakdown"
                          >
                            NLP
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReanalyze(rec.id)}
                            className="p-1.5 rounded-lg border border-[#E6D9CB] hover:border-[#F28C28] text-[#555555] hover:text-[#C86406] transition-colors disabled:opacity-50"
                            title="Re-analyze with current model"
                            aria-label="Re-analyze review"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteOne(rec.id)}
                            className="p-1.5 rounded-lg border border-[#E6D9CB] hover:border-[#E53935] text-[#777777] hover:text-[#E53935] transition-colors disabled:opacity-50"
                            title="Delete record"
                            aria-label="Delete review record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={clearModalOpen}
        title="Clear All Review History?"
        message="This will permanently remove all saved review analyses from the SQLite database and reset dashboard counts to zero."
        confirmLabel="Clear All History"
        onConfirm={handleClearAll}
        onCancel={() => setClearModalOpen(false)}
        busy={clearing}
      />
    </div>
  );
}
