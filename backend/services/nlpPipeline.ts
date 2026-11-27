export interface PreprocessingResult {
  originalText: string;
  cleanedText: string;
  lowercaseText: string;
  specialCharsRemoved: string[];
  specialCharSummary: string;
  tokens: string[];
  stopwordsRemoved: string[];
  filteredTokens: string[];
  lemmatizedTokens: string[];
  lemmatizedText: string;
  bigrams: string[];
}

export interface SentimentResult {
  positivePercent: number;
  negativePercent: number;
  neutralPercent: number;
  dominantSentiment: 'Positive' | 'Negative' | 'Neutral' | 'Mixed';
  compoundScore: number;
  positiveWords: string[];
  negativeWords: string[];
}

export interface SpamPatternObservation {
  repeatedWords: Array<{ word: string; count: number }>;
  promotionalPhrases: string[];
  suspiciousKeywords: string[];
  exclamationCount: number;
  allCapsWordCount: number;
  uppercaseRatio: number;
  emojiCount: number;
  wordCount: number;
  avgWordLength: number;
  uniqueWordRatio: number;
  specificityMarkers: string[];
  hasBalancedContrast: boolean;
}

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'can', 'could',
  'did', 'do', 'does', 'doing', 'for', 'from', 'had', 'has', 'have', 'having', 'he',
  'her', 'here', 'hers', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
  'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not',
  'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'out', 'over',
  'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we',
  'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will',
  'with', 'would', 'you', 'your', 'yours', 'yourself', 'im', 'ive', 'id', 'ill',
  'dont', 'didnt', 'doesnt', 'wasnt', 'werent', 'cant', 'couldnt', 'wouldnt', 'isnt',
  'arent', 'hasnt', 'havent', 'got', 'get', 'also', 'really', 'quite', 'much'
]);

const IRREGULAR_LEMMAS: Record<string, string> = {
  bought: 'buy',
  buying: 'buy',
  buys: 'buy',
  sold: 'sell',
  selling: 'sell',
  paid: 'pay',
  paying: 'pay',
  used: 'use',
  using: 'use',
  uses: 'use',
  worked: 'work',
  working: 'work',
  works: 'work',
  broke: 'break',
  broken: 'break',
  breaking: 'break',
  made: 'make',
  making: 'make',
  makes: 'make',
  arrived: 'arrive',
  arriving: 'arrive',
  arrives: 'arrive',
  ordered: 'order',
  ordering: 'order',
  orders: 'order',
  delivered: 'deliver',
  delivering: 'deliver',
  delivery: 'deliver',
  returned: 'return',
  returning: 'return',
  returns: 'return',
  recommended: 'recommend',
  recommending: 'recommend',
  recommends: 'recommend',
  amazingly: 'amazing',
  perfectly: 'perfect',
  defective: 'defect',
  scratched: 'scratch',
  stopped: 'stop',
  stopping: 'stop',
  better: 'good',
  best: 'best',
  worse: 'bad',
  worst: 'worst',
  batteries: 'battery',
  reviews: 'review',
  reviewed: 'review',
  products: 'product',
  items: 'item',
  months: 'month',
  weeks: 'week',
  days: 'day',
  years: 'year',
  hours: 'hour',
  minutes: 'minute',
  dollars: 'dollar',
  stars: 'star',
  issues: 'issue',
  problems: 'problem',
  features: 'feature',
  materials: 'material',
  buttons: 'button',
  cables: 'cable',
  feels: 'feel',
  feeling: 'feel',
  felt: 'feel',
  looks: 'look',
  looked: 'look',
  looking: 'look',
  seems: 'seem',
  seemed: 'seem',
  tried: 'try',
  trying: 'try',
  tries: 'try',
  loved: 'love',
  loving: 'love',
  loves: 'love',
  hated: 'hate',
  hating: 'hate',
  hates: 'hate',
  expected: 'expect',
  expecting: 'expect',
  expects: 'expect',
  changed: 'change',
  changing: 'change',
  changes: 'change',
  saved: 'save',
  saving: 'save',
  saves: 'save',
  wasted: 'waste',
  wasting: 'waste',
  wastes: 'waste',
  guarantees: 'guarantee',
  guaranteed: 'guarantee',
};

const POSITIVE_LEXICON: Record<string, number> = {
  good: 1.8, great: 2.3, excellent: 2.8, awesome: 2.6, amazing: 2.7, wonderful: 2.6,
  fantastic: 2.7, love: 2.5, loved: 2.4, liked: 1.6, like: 1.2, happy: 2.1,
  satisfied: 2.0, reliable: 2.1, sturdy: 1.9, durable: 2.0, comfortable: 1.9,
  clean: 1.5, smooth: 1.6, fast: 1.5, easy: 1.7, helpful: 1.9, worth: 1.8,
  solid: 1.8, crisp: 1.6, quiet: 1.5, accurate: 1.9, responsive: 1.8,
  perfect: 2.7, best: 2.4, incredible: 2.6, phenomenal: 2.8, unbelievable: 2.4,
  revolutionary: 2.5, lifechanging: 2.6, miraculous: 2.6, recommend: 1.8,
  pleased: 1.9, impressed: 2.1, nice: 1.5, fine: 1.1, decent: 1.3,
  works: 1.3, work: 1.2, bargain: 1.7, quality: 1.6, genuine: 1.6,
};

const NEGATIVE_LEXICON: Record<string, number> = {
  bad: -1.9, terrible: -2.7, awful: -2.7, horrible: -2.8, worst: -2.9,
  poor: -2.0, broken: -2.3, break: -2.0, defect: -2.4, defective: -2.5,
  cheap: -1.7, flimsy: -2.1, useless: -2.6, waste: -2.4, garbage: -2.8,
  trash: -2.7, scam: -2.9, fake: -2.4, disappointed: -2.2, disappointing: -2.2,
  slow: -1.6, loud: -1.4, noisy: -1.6, leaky: -2.0, scratch: -1.5,
  damaged: -2.2, missing: -1.8, late: -1.4, difficult: -1.5, hard: -1.1,
  annoying: -1.8, frustrating: -2.1, unstable: -1.9, crash: -2.2, crashes: -2.2,
  overheats: -2.1, overheat: -2.1, stopped: -1.7, dead: -2.3, fail: -2.2,
  failed: -2.2, hate: -2.5, hated: -2.4, regret: -2.2, refund: -1.7,
  return: -1.3, problem: -1.7, issue: -1.4, flaw: -1.8, weak: -1.6,
};

const NEGATION_WORDS = new Set([
  'not', 'no', 'never', 'neither', 'none', 'hardly', 'barely', 'dont', 'didnt',
  'doesnt', 'isnt', 'arent', 'wasnt', 'werent', 'cant', 'couldnt', 'wouldnt', 'without'
]);

const INTENSIFIERS = new Set(['very', 'extremely', 'super', 'really', 'so', 'absolutely', 'totally', 'completely', '100']);

export const PROMOTIONAL_PHRASES = [
  'best product ever',
  'buy now',
  'must buy',
  'life changing',
  'life-changing',
  'five stars',
  '5 stars',
  '10/10',
  '100% recommend',
  'highly recommend to everyone',
  'changed my life',
  'worth every single penny',
  'click the link',
  'limited time',
  'discount code',
  'promo code',
  'use code',
  'do not hesitate',
  'don\'t hesitate',
  'order yours today',
  'game changer',
  'exceeded all expectations',
  'beyond amazed',
  'miracle product',
  'nothing compares',
  'guaranteed results',
  'best purchase i have ever made',
  'best thing ever',
  'everyone needs this',
  'buy it right now',
];

export const SUSPICIOUS_KEYWORDS = new Set([
  'miracle', 'lifechanging', 'unbelievable', 'guaranteed', 'revolutionary', 'amazing',
  'perfect', 'incredible', 'phenomenal', 'awesome', 'promo', 'discount', 'coupon',
  'link', 'whatsapp', 'telegram', 'click', 'hurry', 'limited', 'offer', 'buy',
  'hesitate', 'flawless', 'perfection', 'obsessed', 'magic', 'magical', '100%',
  'recommend', 'must', 'best', 'everyone', 'forever', 'immediately'
]);

const SPECIFICITY_CUES = [
  /\b\d+\s?(days?|weeks?|months?|years?|hours?|minutes?|mins?|hrs?|oz|ml|gb|mb|kg|lbs?|inches?|cm|mm|watts?|volts?)\b/i,
  /\$\d+(\.\d{2})?/,
  /\b(compared to|on the other hand|however|although|downside|drawback|pros|cons|minor issue|only complaint|packaging|instructions|button|strap|zipper|lid|cord|plug|screen|battery|stitching|handle|size|fit|noise|shipping)\b/i,
];

export function lemmatizeWord(word: string): string {
  if (IRREGULAR_LEMMAS[word]) {
    return IRREGULAR_LEMMAS[word];
  }
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) {
    return word.slice(0, -3) + 'y';
  }
  if (word.endsWith('ing') && word.length > 5) {
    const stem = word.slice(0, -3);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      return stem.slice(0, -1);
    }
    return stem;
  }
  if (word.endsWith('ed') && word.length > 4) {
    const stem = word.slice(0, -2);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      return stem.slice(0, -1);
    }
    return stem;
  }
  if (word.endsWith('ly') && word.length > 5) {
    return word.slice(0, -2);
  }
  if (word.endsWith('es') && word.length > 4 && !word.endsWith('ss')) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && word.length > 3 && !word.endsWith('ss') && !word.endsWith('us')) {
    return word.slice(0, -1);
  }
  return word;
}

export function preprocessText(rawText: string): PreprocessingResult {
  const originalText = rawText;
  const normalizedWhitespace = rawText.replace(/\s+/g, ' ').trim();
  const specialMatches = normalizedWhitespace.match(/[^a-zA-Z0-9\s']/g) ?? [];
  const specialCharsRemoved = Array.from(new Set(specialMatches)).slice(0, 20);

  // Strip URLs first for clean lexical analysis while keeping indicator awareness elsewhere
  const withoutUrls = normalizedWhitespace.replace(/https?:\/\/\S+/gi, ' urltoken ');
  const lowercaseText = withoutUrls.toLowerCase();
  const cleanedText = lowercaseText
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = cleanedText ? cleanedText.split(' ').filter((t) => t.length > 0) : [];
  const stopwordsRemoved: string[] = [];
  const filteredTokens: string[] = [];

  for (const token of tokens) {
    if (STOPWORDS.has(token) || token.length < 2) {
      stopwordsRemoved.push(token);
    } else {
      filteredTokens.push(token);
    }
  }

  const lemmatizedTokens = filteredTokens.map(lemmatizeWord);
  const bigrams: string[] = [];
  for (let i = 0; i < lemmatizedTokens.length - 1; i++) {
    bigrams.push(`${lemmatizedTokens[i]}_${lemmatizedTokens[i + 1]}`);
  }

  const specialCharSummary =
    specialMatches.length === 0
      ? 'No special punctuation or symbol characters removed.'
      : `Stripped ${specialMatches.length} non-alphanumeric symbol character(s) (${specialCharsRemoved.slice(0, 8).join(' ')}) during normalization.`;

  return {
    originalText,
    cleanedText,
    lowercaseText,
    specialCharsRemoved,
    specialCharSummary,
    tokens,
    stopwordsRemoved: Array.from(new Set(stopwordsRemoved)),
    filteredTokens,
    lemmatizedTokens,
    lemmatizedText: lemmatizedTokens.join(' '),
    bigrams,
  };
}

export function analyzeSentiment(rawText: string): SentimentResult {
  const tokens = (rawText.toLowerCase().replace(/['’]/g, '').match(/[a-z0-9]+/g) ?? []);
  let posTotal = 0;
  let negTotal = 0;
  let neutralCount = 0;
  const positiveWords: string[] = [];
  const negativeWords: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev1 = i > 0 ? tokens[i - 1] : '';
    const prev2 = i > 1 ? tokens[i - 2] : '';
    const isNegated = NEGATION_WORDS.has(prev1) || NEGATION_WORDS.has(prev2);
    const boost = INTENSIFIERS.has(prev1) ? 1.35 : 1.0;

    if (POSITIVE_LEXICON[token] !== undefined) {
      const val = POSITIVE_LEXICON[token] * boost;
      if (isNegated) {
        negTotal += val * 0.85;
        negativeWords.push(`not ${token}`);
      } else {
        posTotal += val;
        positiveWords.push(token);
      }
    } else if (NEGATIVE_LEXICON[token] !== undefined) {
      const val = Math.abs(NEGATIVE_LEXICON[token]) * boost;
      if (isNegated) {
        posTotal += val * 0.7;
        positiveWords.push(`not ${token}`);
      } else {
        negTotal += val;
        negativeWords.push(token);
      }
    } else {
      neutralCount += 1;
    }
  }

  // Exclamation boost for strong positive/negative emotion
  const exclamations = (rawText.match(/!/g) ?? []).length;
  if (exclamations > 0 && posTotal > negTotal) {
    posTotal += Math.min(exclamations, 4) * 0.3;
  } else if (exclamations > 0 && negTotal > posTotal) {
    negTotal += Math.min(exclamations, 4) * 0.3;
  }

  const neutralWeight = Math.max(neutralCount * 0.45, tokens.length === 0 ? 1 : 0.8);
  const sum = posTotal + negTotal + neutralWeight;

  const positivePercent = Math.round((posTotal / sum) * 100);
  const negativePercent = Math.round((negTotal / sum) * 100);
  const neutralPercent = Math.max(0, 100 - positivePercent - negativePercent);

  const compoundRaw = (posTotal - negTotal) / Math.max(1, posTotal + negTotal + 2);
  const compoundScore = Number(Math.max(-1, Math.min(1, compoundRaw)).toFixed(3));

  let dominantSentiment: SentimentResult['dominantSentiment'] = 'Neutral';
  if (positivePercent >= 25 && negativePercent >= 20) {
    dominantSentiment = 'Mixed';
  } else if (compoundScore >= 0.12) {
    dominantSentiment = 'Positive';
  } else if (compoundScore <= -0.12) {
    dominantSentiment = 'Negative';
  }

  return {
    positivePercent,
    negativePercent,
    neutralPercent,
    dominantSentiment,
    compoundScore,
    positiveWords: Array.from(new Set(positiveWords)).slice(0, 12),
    negativeWords: Array.from(new Set(negativeWords)).slice(0, 12),
  };
}

export function extractSpamPatterns(rawText: string, prep: PreprocessingResult): SpamPatternObservation {
  const lower = rawText.toLowerCase();

  // Repeated non-stopword words (count >= 2)
  const counts = new Map<string, number>();
  for (const tok of prep.filteredTokens) {
    if (tok === 'urltoken') continue;
    counts.set(tok, (counts.get(tok) ?? 0) + 1);
  }
  const repeatedWords = Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  // Promotional phrases
  const promotionalPhrases = PROMOTIONAL_PHRASES.filter((phrase) => lower.includes(phrase));

  // Suspicious keywords actually present
  const suspiciousKeywords = Array.from(
    new Set(
      prep.tokens.filter(
        (t) => SUSPICIOUS_KEYWORDS.has(t) || t === 'urltoken'
      )
    )
  ).slice(0, 12);

  const exclamationCount = (rawText.match(/!/g) ?? []).length;
  const rawWords = rawText.trim().split(/\s+/).filter(Boolean);
  const allCapsWordCount = rawWords.filter((w) => w.length >= 3 && /^[A-Z]{3,}$/.test(w.replace(/[^A-Za-z]/g, ''))).length;

  const letters = rawText.match(/[A-Za-z]/g) ?? [];
  const upperLetters = rawText.match(/[A-Z]/g) ?? [];
  const uppercaseRatio = letters.length > 0 ? Number((upperLetters.length / letters.length).toFixed(3)) : 0;

  const emojiMatches = rawText.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) ?? [];
  const emojiCount = emojiMatches.length;

  const wordCount = prep.tokens.length;
  const avgWordLength =
    wordCount > 0
      ? Number((prep.tokens.reduce((acc, t) => acc + t.length, 0) / wordCount).toFixed(2))
      : 0;
  const uniqueWordRatio =
    wordCount > 0 ? Number((new Set(prep.tokens).size / wordCount).toFixed(3)) : 1;

  const specificityMarkers: string[] = [];
  for (const regex of SPECIFICITY_CUES) {
    const match = rawText.match(regex);
    if (match) {
      specificityMarkers.push(match[0]);
    }
  }

  const hasBalancedContrast = /\b(however|although|but|except|minor|downside|wish|slightly|even though|pros|cons)\b/i.test(rawText);

  return {
    repeatedWords,
    promotionalPhrases,
    suspiciousKeywords,
    exclamationCount,
    allCapsWordCount,
    uppercaseRatio,
    emojiCount,
    wordCount,
    avgWordLength,
    uniqueWordRatio,
    specificityMarkers: Array.from(new Set(specificityMarkers)).slice(0, 8),
    hasBalancedContrast,
  };
}
