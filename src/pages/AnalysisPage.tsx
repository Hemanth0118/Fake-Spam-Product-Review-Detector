import React from 'react';
import { ArrowLeft, Info } from 'lucide-react';
import type { SavedReviewRecord } from '../services/apiClient';
import {
  SentimentDistributionChart,
  TfidfImportantWordsChart,
} from '../components/Charts';
import { EmptyState } from '../components/EmptyState';

export function AnalysisPage({
  record,
  onGoToDetector,
}: {
  record: SavedReviewRecord | null;
  onGoToDetector: () => void;
}) {
  if (!record) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242424] tracking-tight">
            Detailed NLP Analysis
          </h1>
          <p className="text-sm text-[#777777] mt-1">
            Inspect preprocessing, TF-IDF term weights, sentiment scores, and spam pattern evidence.
          </p>
        </div>
        <EmptyState
          title="No review selected for NLP inspection"
          description="Analyze a review in Review Detector or open a saved record from History to inspect its step-by-step preprocessing, TF-IDF vectors, and model explanation."
          actionLabel="Go to Review Detector"
          onAction={onGoToDetector}
        />
      </div>
    );
  }

  const { preprocessing, tfidfTerms, topContributions, sentiment, patterns, explanation } =
    record.analysis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#C86406] font-semibold">
            NLP Pipeline Breakdown · {record.id}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242424] tracking-tight mt-0.5">
            Detailed NLP Analysis
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToDetector}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E6D9CB] hover:border-[#F28C28] text-xs font-semibold text-[#242424] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Detector</span>
        </button>
      </div>

      {/* A. Text Preprocessing */}
      <section className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#242424]">A. Text Preprocessing</h2>
          <p className="text-xs text-[#777777] mt-0.5">
            Step-by-step transformation from raw customer text to lemmatized tokens
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-1.5">
            <p className="font-semibold text-[#777777]">Original Text</p>
            <p className="text-sm text-[#242424] leading-relaxed whitespace-pre-wrap">
              {preprocessing.originalText}
            </p>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-1.5">
            <p className="font-semibold text-[#777777]">Lowercase Conversion</p>
            <p className="text-sm text-[#242424] leading-relaxed font-mono break-words">
              {preprocessing.lowercaseText}
            </p>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-1.5">
            <p className="font-semibold text-[#777777]">Cleaned Text</p>
            <p className="text-sm text-[#242424] leading-relaxed font-mono break-words">
              {preprocessing.cleanedText || '(empty after cleaning)'}
            </p>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-1.5">
            <p className="font-semibold text-[#777777]">Special Character Handling</p>
            <p className="text-sm text-[#242424] leading-relaxed">
              {preprocessing.specialCharSummary}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
            <p className="font-semibold text-[#777777] tabular-nums">
              Tokenized Words ({preprocessing.tokens.length})
            </p>
            <p className="font-mono text-[#242424] leading-relaxed break-words">
              {preprocessing.tokens.join(' · ') || 'None'}
            </p>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
            <p className="font-semibold text-[#777777] tabular-nums">
              Stopwords Removed ({preprocessing.stopwordsRemoved.length})
            </p>
            <p className="font-mono text-[#777777] leading-relaxed break-words">
              {preprocessing.stopwordsRemoved.join(' · ') || 'None removed'}
            </p>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
            <p className="font-semibold text-[#777777] tabular-nums">
              Lemmatized Text ({preprocessing.lemmatizedTokens.length} terms)
            </p>
            <p className="font-mono text-[#242424] leading-relaxed break-words">
              {preprocessing.lemmatizedText || 'None'}
            </p>
          </div>
        </div>
      </section>

      {/* B. TF-IDF Analysis */}
      <section className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#242424]">B. TF-IDF Analysis</h2>
          <p className="text-xs text-[#777777] mt-0.5">
            Extracted n-gram feature weights from the fitted training vocabulary and linear model
            contributions
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#777777] mb-2">
              Important Extracted Terms (TF-IDF Score)
            </p>
            <TfidfImportantWordsChart terms={tfidfTerms} />
          </div>

          <div className="lg:col-span-6 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EFE2D3] text-[#777777]">
                  <th className="py-2 pr-3 font-medium">Term</th>
                  <th className="py-2 pr-3 font-medium text-right">TF</th>
                  <th className="py-2 pr-3 font-medium text-right">IDF</th>
                  <th className="py-2 pr-3 font-medium text-right">TF-IDF</th>
                  <th className="py-2 font-medium text-right">Model Direction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EDE4] font-mono tabular-nums">
                {tfidfTerms.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-[#777777] font-sans">
                      No vocabulary terms matched in this brief input.
                    </td>
                  </tr>
                ) : (
                  tfidfTerms.slice(0, 10).map((row) => {
                    const contrib = topContributions.find((c) => c.term === row.term);
                    return (
                      <tr key={row.term}>
                        <td className="py-2 pr-3 font-sans font-medium text-[#242424]">
                          {row.term.replace(/_/g, ' ')}
                        </td>
                        <td className="py-2 pr-3 text-right text-[#555555]">{row.tf}</td>
                        <td className="py-2 pr-3 text-right text-[#555555]">{row.idf}</td>
                        <td className="py-2 pr-3 text-right font-semibold text-[#242424]">
                          {row.tfidf}
                        </td>
                        <td className="py-2 text-right font-sans text-xs font-semibold">
                          {contrib ? (
                            <span
                              className={
                                contrib.contribution > 0 ? 'text-[#E53935]' : 'text-[#269B62]'
                              }
                            >
                              {contrib.contribution > 0 ? '+' : ''}
                              {contrib.contribution} (
                              {contrib.contribution > 0 ? 'Spam' : 'Genuine'})
                            </span>
                          ) : (
                            <span className="text-[#777777]">Neutral</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* C. Sentiment Analysis & D. Spam Pattern Detection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#242424]">C. Sentiment Analysis</h2>
            <p className="text-xs text-[#777777] mt-0.5">
              Dominant tone: {sentiment.dominantSentiment} (Compound:{' '}
              <span className="font-mono tabular-nums">{sentiment.compoundScore}</span>)
            </p>
          </div>

          <SentimentDistributionChart
            positive={sentiment.positivePercent}
            negative={sentiment.negativePercent}
            neutral={sentiment.neutralPercent}
          />

          <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-[#555555]">
            <Info className="w-4 h-4 text-[#C86406] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Sentiment polarity and fake-review classification are separate tasks: positive reviews
              are not automatically fake, and negative reviews are not automatically genuine.
            </p>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#242424]">
              D. Spam Pattern Detection
            </h2>
            <p className="text-xs text-[#777777] mt-0.5">
              Structural, lexical, and promotional pattern observations calculated from the text
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
              <span className="text-[#777777] block">Word Count</span>
              <span className="font-mono text-base font-bold text-[#242424] tabular-nums">
                {patterns.wordCount}
              </span>
            </div>
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
              <span className="text-[#777777] block">Unique Ratio</span>
              <span className="font-mono text-base font-bold text-[#242424] tabular-nums">
                {Math.round(patterns.uniqueWordRatio * 100)}%
              </span>
            </div>
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
              <span className="text-[#777777] block">Exclamations</span>
              <span className="font-mono text-base font-bold text-[#242424] tabular-nums">
                {patterns.exclamationCount}
              </span>
            </div>
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3">
              <span className="text-[#777777] block">All-Caps Words</span>
              <span className="font-mono text-base font-bold text-[#242424] tabular-nums">
                {patterns.allCapsWordCount}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3.5">
              <p className="font-semibold text-[#242424] mb-1">Promotional Language Indicators</p>
              <p className="text-[#555555]">
                {patterns.promotionalPhrases.length > 0
                  ? patterns.promotionalPhrases.join(', ')
                  : 'No canned promotional phrases detected.'}
              </p>
            </div>

            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3.5">
              <p className="font-semibold text-[#242424] mb-1">Repeated Word Analysis</p>
              <p className="text-[#555555]">
                {patterns.repeatedWords.length > 0
                  ? patterns.repeatedWords.map((r) => `${r.word} (×${r.count})`).join(', ')
                  : 'No excessive content-word repetition detected.'}
              </p>
            </div>

            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3.5">
              <p className="font-semibold text-[#242424] mb-1">Specificity & Context Cues</p>
              <p className="text-[#555555]">
                {patterns.specificityMarkers.length > 0
                  ? `Detected concrete details: ${patterns.specificityMarkers.join(', ')}`
                  : 'No quantitative measurements, durations, or component-specific references matched.'}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* E. Final Model Explanation */}
      <section className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE4] pb-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#242424]">
              E. Final Model Explanation
            </h2>
            <p className="text-xs text-[#777777]">
              Model: {record.analysis.modelAlgorithm} · {record.analysis.confidenceMode}
            </p>
          </div>
          <span
            className={`text-sm font-bold ${
              record.classification === 'LIKELY FAKE / SPAM'
                ? 'text-[#E53935]'
                : record.classification === 'LIKELY GENUINE / HUMAN'
                  ? 'text-[#269B62]'
                  : 'text-[#C86406]'
            }`}
          >
            {record.classification} ({record.fakeConfidence}% Fake / {record.genuineConfidence}%
            Genuine)
          </span>
        </div>

        <p className="text-sm text-[#242424] leading-relaxed">{explanation.confidenceLevelText}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
            <p className="font-semibold text-[#242424]">Model Limitations</p>
            <ul className="list-disc pl-4 space-y-1.5 text-[#555555] leading-relaxed">
              {explanation.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
            <p className="font-semibold text-[#242424]">Verification Recommendation</p>
            <p className="text-[#555555] leading-relaxed">
              {explanation.manualVerificationRecommended
                ? 'Manual verification is recommended: this review is brief or falls within the uncertain confidence zone. Check reviewer history, verified purchase badges, and product-specific photos before deciding.'
                : 'Confidence exceeds the 60% threshold, though statistical text models should always be combined with platform purchase verification and cross-review context.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
