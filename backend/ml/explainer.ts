import { PreprocessingResult, SentimentResult, SpamPatternObservation } from '../services/nlpPipeline';
import { ClassificationLabel } from '../utils/config';

export interface ExplanationResult {
  classification: ClassificationLabel;
  confidenceLevelText: string;
  fakeReasons: string[];
  genuineReasons: string[];
  highlightedPhrases: string[];
  limitations: string[];
  manualVerificationRecommended: boolean;
}

export function generateExplanation(params: {
  rawText: string;
  fakeConfidence: number;
  genuineConfidence: number;
  prep: PreprocessingResult;
  sentiment: SentimentResult;
  patterns: SpamPatternObservation;
  topContributions: Array<{ term: string; contribution: number }>;
}): ExplanationResult {
  const { rawText, fakeConfidence, genuineConfidence, prep, patterns, topContributions } = params;

  let classification: ClassificationLabel;
  if (fakeConfidence >= 60) {
    classification = 'LIKELY FAKE / SPAM';
  } else if (genuineConfidence >= 60) {
    classification = 'LIKELY GENUINE / HUMAN';
  } else {
    classification = 'UNCERTAIN — MANUAL REVIEW';
  }

  const manualVerificationRecommended = classification === 'UNCERTAIN — MANUAL REVIEW' || patterns.wordCount < 6;

  let confidenceLevelText: string;
  if (fakeConfidence >= 75) {
    confidenceLevelText =
      'High estimated model confidence — the text contains multiple linguistic and structural patterns strongly associated with spam or promotional reviews.';
  } else if (fakeConfidence >= 60) {
    confidenceLevelText =
      'Moderate estimated model confidence — the text shows noticeable promotional or repetitive signals, though some elements remain ambiguous.';
  } else if (genuineConfidence >= 75) {
    confidenceLevelText =
      'High estimated model confidence — the text exhibits natural human phrasing, concrete usage details, and few promotional spam markers.';
  } else if (genuineConfidence >= 60) {
    confidenceLevelText =
      'Moderate estimated model confidence — the text leans toward genuine customer feedback, with minor overlap with generic praise or brevity.';
  } else {
    confidenceLevelText =
      'Uncertain result — manual verification is recommended. The review is brief or contains mixed signals without clear spam or genuine dominance.';
  }

  // Build grounded Fake indicators (ONLY if supported by actual text & model features)
  const fakeReasons: string[] = [];

  if (patterns.promotionalPhrases.length > 0) {
    fakeReasons.push(
      `Contains promotional or sales-style phrases commonly found in spam reviews (${patterns.promotionalPhrases
        .slice(0, 3)
        .map((p) => `"${p}"`)
        .join(', ')}).`
    );
  }

  if (patterns.repeatedWords.length > 0) {
    fakeReasons.push(
      `Repeated non-stopword terms detected (${patterns.repeatedWords
        .slice(0, 3)
        .map((r) => `"${r.word}" ×${r.count}`)
        .join(', ')}), suggesting unnatural keyword repetition.`
    );
  }

  if (/(https?:\/\/|www\.|promo\s*code|discount\s*code|use\s*code|whatsapp|telegram|click\s*(the\s*)?link)/i.test(rawText)) {
    fakeReasons.push('Includes referral links, coupon/promo codes, or external contact calls to action.');
  }

  if (patterns.exclamationCount >= 3 || patterns.allCapsWordCount >= 2) {
    fakeReasons.push(
      `Elevated formatting intensity (${patterns.exclamationCount} exclamation mark(s), ${patterns.allCapsWordCount} all-caps word(s)) typical of exaggerated hype.`
    );
  }

  const spamContributors = topContributions
    .filter((c) => c.contribution > 0.05)
    .slice(0, 4)
    .map((c) => c.term.replace('_', ' '));
  if (spamContributors.length > 0) {
    fakeReasons.push(
      `TF-IDF model weights flagged high-spam-association terms: ${spamContributors
        .map((t) => `"${t}"`)
        .join(', ')}.`
    );
  }

  if (patterns.wordCount >= 6 && patterns.specificityMarkers.length === 0 && patterns.suspiciousKeywords.length >= 2) {
    fakeReasons.push('Relies on broad, generic superlatives without concrete product specifications or usage timelines.');
  }

  // Build grounded Genuine indicators (ONLY if supported by actual text & model features)
  const genuineReasons: string[] = [];

  if (patterns.specificityMarkers.length > 0) {
    genuineReasons.push(
      `Includes concrete product or usage details (${patterns.specificityMarkers
        .slice(0, 4)
        .map((s) => `"${s}"`)
        .join(', ')}), which is characteristic of firsthand experience.`
    );
  }

  if (patterns.hasBalancedContrast) {
    genuineReasons.push(
      'Presents balanced feedback using qualifying or contrasting language (e.g., weighing advantages alongside minor drawbacks).'
    );
  }

  if (patterns.wordCount >= 12 && patterns.uniqueWordRatio >= 0.72 && patterns.promotionalPhrases.length === 0) {
    genuineReasons.push(
      `Natural vocabulary variety (${Math.round(patterns.uniqueWordRatio * 100)}% unique tokens) without canned promotional templates.`
    );
  }

  const genuineContributors = topContributions
    .filter((c) => c.contribution < -0.05)
    .slice(0, 4)
    .map((c) => c.term.replace('_', ' '));
  if (genuineContributors.length > 0) {
    genuineReasons.push(
      `TF-IDF model weights identified grounded, experience-oriented terms: ${genuineContributors
        .map((t) => `"${t}"`)
        .join(', ')}.`
    );
  }

  if (patterns.exclamationCount <= 1 && patterns.allCapsWordCount === 0 && prep.tokens.length >= 5) {
    genuineReasons.push('Measured tone and restrained punctuation without aggressive sales urgency.');
  }

  // Highlighted suspicious words/phrases actually present in text
  const highlightSet = new Set<string>();
  for (const phrase of patterns.promotionalPhrases) {
    highlightSet.add(phrase);
  }
  for (const kw of patterns.suspiciousKeywords) {
    if (kw !== 'urltoken') highlightSet.add(kw);
  }
  for (const rep of patterns.repeatedWords) {
    if (rep.count >= 3) highlightSet.add(rep.word);
  }
  for (const c of topContributions) {
    if (c.contribution > 0.12 && !c.term.includes('_')) {
      highlightSet.add(c.term);
    }
  }

  const highlightedPhrases = Array.from(highlightSet).slice(0, 12);

  const limitations = [
    'Estimated confidence reflects statistical TF-IDF + linear model probabilities on text patterns, not proof of reviewer identity or purchase history.',
    'Well-written deceptive reviews without promotional clichés or very short genuine reviews (< 8 words) carry higher classification uncertainty.',
    'Spelling mistakes, emojis, and strong positive or negative sentiment alone do not determine whether a review is fake or genuine.',
  ];

  return {
    classification,
    confidenceLevelText,
    fakeReasons,
    genuineReasons,
    highlightedPhrases,
    limitations,
    manualVerificationRecommended,
  };
}
