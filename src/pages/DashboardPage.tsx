import React from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type { DashboardPayload, SavedReviewRecord } from '../services/apiClient';
import {
  FakeVsGenuineDonutChart,
  HistoricalDetectionTrendChart,
  ReviewDistributionBarChart,
} from '../components/Charts';
import { EmptyState } from '../components/EmptyState';

export function DashboardPage({
  data,
  loading,
  error,
  onRefresh,
  onNavigateToDetector,
  onOpenSavedReview,
}: {
  data: DashboardPayload | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigateToDetector: () => void;
  onOpenSavedReview: (record: SavedReviewRecord) => void;
}) {
  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-72 bg-[#EFE2D3] rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white border border-[#EFE2D3] rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white border border-[#EFE2D3] rounded-2xl" />
          <div className="h-72 bg-white border border-[#EFE2D3] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white border border-[#E53935]/30 rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-[#E53935]">Unable to load dashboard</p>
        <p className="text-xs text-[#777777]">{error}</p>
        <button
          type="button"
          onClick={onRefresh}
          className="px-4 py-2 rounded-xl bg-[#F28C28] text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats ?? {
    totalReviews: 0,
    fakeCount: 0,
    genuineCount: 0,
    uncertainCount: 0,
    textCount: 0,
    imageCount: 0,
    avgFakeConfidence: 0,
    avgGenuineConfidence: 0,
    confidenceDistribution: { high: 0, moderate: 0, low: 0 },
    dailyActivity: [],
    recentAnalyses: [],
  };

  const evaluation = data?.modelEvaluation;
  const accuracyDisplay =
    evaluation && evaluation.evaluated
      ? `${(evaluation.testMetrics.accuracy * 100).toFixed(1)}%`
      : 'Not evaluated';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242424] tracking-tight">
            Review Detection Dashboard
          </h1>
          <p className="text-sm text-[#777777] mt-1">
            Live detection counts from SQLite storage paired with held-out model evaluation metrics.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E6D9CB] hover:border-[#F28C28] text-xs font-medium text-[#242424] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToDetector}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Analyze New Review</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#777777]">Total Reviews Checked</span>
            <FileCheck2 className="w-4 h-4 text-[#F28C28]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#242424] tabular-nums">
            {stats.totalReviews}
          </p>
          <p className="text-xs text-[#777777] tabular-nums">
            {stats.textCount} Text · {stats.imageCount} Image OCR
          </p>
        </div>

        <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#777777]">Fake Reviews Detected</span>
            <ShieldAlert className="w-4 h-4 text-[#E53935]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#E53935] tabular-nums">
            {stats.fakeCount}
          </p>
          <p className="text-xs text-[#777777] tabular-nums">
            {stats.totalReviews > 0
              ? `${Math.round((stats.fakeCount / stats.totalReviews) * 100)}% of checked reviews`
              : 'No reviews analyzed yet'}
          </p>
        </div>

        <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#777777]">Genuine Reviews Detected</span>
            <CheckCircle2 className="w-4 h-4 text-[#269B62]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#269B62] tabular-nums">
            {stats.genuineCount}
          </p>
          <p className="text-xs text-[#777777] tabular-nums">
            {stats.totalReviews > 0
              ? `${Math.round((stats.genuineCount / stats.totalReviews) * 100)}% of checked reviews`
              : 'No reviews analyzed yet'}
          </p>
        </div>

        <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#777777]">Model Accuracy</span>
            <Target className="w-4 h-4 text-[#F28C28]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#242424] tabular-nums">
            {accuracyDisplay}
          </p>
          <p className="text-xs text-[#777777] tabular-nums">
            {evaluation?.evaluated
              ? `Held-out test split (n=${evaluation.testMetrics.sampleCount}) · F1 ${(
                  evaluation.testMetrics.f1Score * 100
                ).toFixed(1)}%`
              : 'Evaluation dataset not yet run'}
          </p>
        </div>
      </div>

      {/* Empty state if 0 reviews checked */}
      {stats.totalReviews === 0 ? (
        <EmptyState
          title="No reviews have been analyzed yet"
          description="Submit a product or service review via text or image upload to populate detection distributions, daily activity trends, and recent analyses."
          actionLabel="Analyze New Review"
          onAction={onNavigateToDetector}
        />
      ) : (
        <>
          {/* Review Detection Overview & Fake vs Genuine Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#242424]">
                  Fake vs Genuine Distribution
                </h2>
                <p className="text-xs text-[#777777] mt-0.5">
                  Proportional share across all stored review classifications
                </p>
              </div>
              <FakeVsGenuineDonutChart
                fakeValue={stats.fakeCount}
                genuineValue={stats.genuineCount}
                uncertainValue={stats.uncertainCount}
                unit=" reviews"
              />
            </div>

            <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#242424]">
                  Review Detection Overview
                </h2>
                <p className="text-xs text-[#777777] mt-0.5">
                  Total counts by classification outcome including uncertain manual-review cases
                </p>
              </div>
              <ReviewDistributionBarChart
                fakeCount={stats.fakeCount}
                genuineCount={stats.genuineCount}
                uncertainCount={stats.uncertainCount}
              />
            </div>
          </div>

          {/* Daily Detection Activity & Confidence Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#242424]">
                  Daily Detection Activity
                </h2>
                <p className="text-xs text-[#777777] mt-0.5">
                  Historical Fake vs. Genuine detections grouped by analysis date
                </p>
              </div>
              <HistoricalDetectionTrendChart dailyActivity={stats.dailyActivity} />
            </div>

            <div className="lg:col-span-5 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#242424]">
                  Detection Confidence Overview
                </h2>
                <p className="text-xs text-[#777777] mt-0.5">
                  Distribution of model certainty across analyzed reviews
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#242424]">High Confidence (75%–98%)</span>
                    <span className="font-mono text-[#242424] tabular-nums">
                      {stats.confidenceDistribution.high}
                    </span>
                  </div>
                  <div className="h-2 bg-[#FFF1E3] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#269B62] rounded-full"
                      style={{
                        width: `${
                          stats.totalReviews > 0
                            ? (stats.confidenceDistribution.high / stats.totalReviews) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#242424]">Moderate Confidence (60%–74%)</span>
                    <span className="font-mono text-[#242424] tabular-nums">
                      {stats.confidenceDistribution.moderate}
                    </span>
                  </div>
                  <div className="h-2 bg-[#FFF1E3] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#F28C28] rounded-full"
                      style={{
                        width: `${
                          stats.totalReviews > 0
                            ? (stats.confidenceDistribution.moderate / stats.totalReviews) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#242424]">Uncertain (&lt; 60%)</span>
                    <span className="font-mono text-[#242424] tabular-nums">
                      {stats.confidenceDistribution.low}
                    </span>
                  </div>
                  <div className="h-2 bg-[#FFF1E3] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#777777] rounded-full"
                      style={{
                        width: `${
                          stats.totalReviews > 0
                            ? (stats.confidenceDistribution.low / stats.totalReviews) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F3ECE4] grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[#777777] block">Avg Fake Score</span>
                  <span className="font-mono text-base font-semibold text-[#E53935] tabular-nums">
                    {stats.avgFakeConfidence}%
                  </span>
                </div>
                <div>
                  <span className="text-[#777777] block">Avg Genuine Score</span>
                  <span className="font-mono text-base font-semibold text-[#269B62] tabular-nums">
                    {stats.avgGenuineConfidence}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Review Analyses */}
          <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#242424]">
                  Recent Review Analyses
                </h2>
                <p className="text-xs text-[#777777] mt-0.5">
                  Click any entry to inspect its saved NLP analysis without re-running the model
                </p>
              </div>
              <Activity className="w-4 h-4 text-[#F28C28]" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFE2D3] text-xs text-[#777777]">
                    <th className="py-2.5 pr-4 font-medium">Review ID</th>
                    <th className="py-2.5 pr-4 font-medium">Preview</th>
                    <th className="py-2.5 pr-4 font-medium">Input</th>
                    <th className="py-2.5 pr-4 font-medium">Classification</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Fake / Genuine</th>
                    <th className="py-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EDE4] text-sm">
                  {stats.recentAnalyses.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onOpenSavedReview(item)}
                      className="hover:bg-[#FFF9F3] cursor-pointer transition-colors"
                    >
                      <td className="py-3 pr-4 font-mono text-xs font-medium text-[#C86406] whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="py-3 pr-4 max-w-xs truncate text-[#242424]">
                        {item.reviewText}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#777777] whitespace-nowrap">
                        {item.inputType}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            item.classification === 'LIKELY FAKE / SPAM'
                              ? 'text-[#E53935]'
                              : item.classification === 'LIKELY GENUINE / HUMAN'
                                ? 'text-[#269B62]'
                                : 'text-[#C86406]'
                          }
                        >
                          {item.classification}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="text-[#E53935]">{item.fakeConfidence}%</span>
                        <span className="text-[#777777] mx-1">/</span>
                        <span className="text-[#269B62]">{item.genuineConfidence}%</span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-[#777777] tabular-nums whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Model Evaluation Benchmark & 8 NLP Processing Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#242424]">
                NLP Processing Status
              </h2>
              <p className="text-xs text-[#777777] mt-0.5">
                Actual active runtime status of each pipeline module
              </p>
            </div>
            <Cpu className="w-4 h-4 text-[#F28C28]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(data?.nlpStatus ?? []).map((mod) => (
              <div
                key={mod.name}
                className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#242424] truncate">{mod.name}</p>
                  <p className="text-xs text-[#777777] truncate">{mod.detail}</p>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    mod.active ? 'text-[#269B62]' : 'text-[#777777]'
                  }`}
                >
                  {mod.active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#242424]">
              Evaluation Benchmark
            </h2>
            <p className="text-xs text-[#777777] mt-0.5">
              {evaluation?.datasetMode || 'Sample dataset evaluation'}
            </p>
          </div>

          {evaluation?.evaluated ? (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
                  <span className="text-[#777777] block">Precision (Test)</span>
                  <span className="font-mono text-lg font-bold text-[#242424] tabular-nums">
                    {(evaluation.testMetrics.precision * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
                  <span className="text-[#777777] block">Recall (Test)</span>
                  <span className="font-mono text-lg font-bold text-[#242424] tabular-nums">
                    {(evaluation.testMetrics.recall * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
                  <span className="text-[#777777] block">Val Accuracy</span>
                  <span className="font-mono text-lg font-bold text-[#242424] tabular-nums">
                    {(
                      (evaluation.selectedAlgorithm === 'LogisticRegression'
                        ? evaluation.validationComparison.logisticRegression.accuracy
                        : evaluation.validationComparison.linearSvm.accuracy) * 100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
                <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
                  <span className="text-[#777777] block">Selected Model</span>
                  <span className="font-mono text-xs font-semibold text-[#C86406] block mt-1">
                    {evaluation.selectedAlgorithm}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#777777] leading-relaxed">
                Confusion Matrix (Test n={evaluation.testMetrics.sampleCount}): TP{' '}
                {evaluation.testMetrics.confusionMatrix.truePositive} · TN{' '}
                {evaluation.testMetrics.confusionMatrix.trueNegative} · FP{' '}
                {evaluation.testMetrics.confusionMatrix.falsePositive} · FN{' '}
                {evaluation.testMetrics.confusionMatrix.falseNegative}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#777777]">Not evaluated.</p>
          )}
        </div>
      </div>
    </div>
  );
}
