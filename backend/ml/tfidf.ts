import { preprocessText, extractSpamPatterns } from '../services/nlpPipeline';

export interface TfidfVector {
  indices: number[];
  values: number[];
  terms: Array<{ term: string; tfidf: number; tf: number; idf: number }>;
}

export interface SerializedTfidf {
  vocabulary: Record<string, number>;
  idf: number[];
  featureNames: string[];
  numTextFeatures: number;
}

export const STRUCTURAL_FEATURE_NAMES = [
  'meta_promotional_phrase_density',
  'meta_suspicious_keyword_density',
  'meta_repeated_word_ratio',
  'meta_exclamation_burst',
  'meta_all_caps_ratio',
  'meta_specificity_density',
  'meta_balanced_contrast',
  'meta_url_or_promo_cue',
] as const;

export class TfidfVectorizer {
  private vocabulary = new Map<string, number>();
  private idf: number[] = [];
  private featureNames: string[] = [];
  private minDf: number;
  private maxFeatures: number;

  constructor(minDf = 2, maxFeatures = 1500) {
    this.minDf = minDf;
    this.maxFeatures = maxFeatures;
  }

  private extractDocTokens(text: string): {
    allTerms: string[];
    structural: number[];
  } {
    const prep = preprocessText(text);
    const patterns = extractSpamPatterns(text, prep);
    const allTerms = [...prep.lemmatizedTokens, ...prep.bigrams];

    const tokenCount = Math.max(1, patterns.wordCount);
    const promoDensity = Math.min(1, patterns.promotionalPhrases.length / 2);
    const suspiciousDensity = Math.min(1, patterns.suspiciousKeywords.length / Math.max(3, tokenCount * 0.4));
    const repeatedRatio = Math.min(
      1,
      patterns.repeatedWords.reduce((sum, r) => sum + (r.count - 1), 0) / Math.max(3, tokenCount * 0.35)
    );
    const exclamationBurst = Math.min(1, patterns.exclamationCount / 4);
    const allCapsRatio = Math.min(1, patterns.allCapsWordCount / 3);
    const specificityDensity = Math.min(1, patterns.specificityMarkers.length / 2);
    const balancedContrast = patterns.hasBalancedContrast ? 1 : 0;
    const urlOrPromoCue =
      /(https?:\/\/|www\.|promo\s*code|discount\s*code|use\s*code|whatsapp|telegram|click\s*(the\s*)?link)/i.test(text)
        ? 1
        : 0;

    return {
      allTerms,
      structural: [
        promoDensity,
        suspiciousDensity,
        repeatedRatio,
        exclamationBurst,
        allCapsRatio,
        specificityDensity,
        balancedContrast,
        urlOrPromoCue,
      ],
    };
  }

  public fit(documents: string[]): void {
    const dfCounts = new Map<string, number>();
    const totalDocs = documents.length;

    for (const doc of documents) {
      const { allTerms } = this.extractDocTokens(doc);
      const uniqueInDoc = new Set(allTerms);
      for (const term of uniqueInDoc) {
        dfCounts.set(term, (dfCounts.get(term) ?? 0) + 1);
      }
    }

    const eligible = Array.from(dfCounts.entries())
      .filter(([, df]) => df >= this.minDf)
      .sort((a, b) => b[1] - a[1])
      .slice(0, this.maxFeatures);

    this.vocabulary.clear();
    this.idf = [];
    this.featureNames = [];

    eligible.forEach(([term, df], idx) => {
      this.vocabulary.set(term, idx);
      // Smooth IDF: log((1 + N) / (1 + df)) + 1
      const idfVal = Math.log((1 + totalDocs) / (1 + df)) + 1;
      this.idf.push(idfVal);
      this.featureNames.push(term);
    });

    // Append structural NLP features after text n-grams
    for (const sf of STRUCTURAL_FEATURE_NAMES) {
      this.featureNames.push(sf);
    }
  }

  public getFeatureCount(): number {
    return this.idf.length + STRUCTURAL_FEATURE_NAMES.length;
  }

  public getTextFeatureCount(): number {
    return this.idf.length;
  }

  public getFeatureName(index: number): string {
    return this.featureNames[index] ?? `feature_${index}`;
  }

  public transformOne(text: string): TfidfVector {
    const { allTerms, structural } = this.extractDocTokens(text);
    const tfCounts = new Map<number, number>();
    const termLookup = new Map<number, string>();

    for (const term of allTerms) {
      const idx = this.vocabulary.get(term);
      if (idx !== undefined) {
        tfCounts.set(idx, (tfCounts.get(idx) ?? 0) + 1);
        termLookup.set(idx, term);
      }
    }

    const rawValues: Array<{ index: number; val: number; tf: number; idf: number; term: string }> = [];
    let normSq = 0;

    for (const [idx, count] of tfCounts.entries()) {
      // Sublinear TF scaling: 1 + log(tf)
      const tf = 1 + Math.log(count);
      const idf = this.idf[idx];
      const val = tf * idf;
      normSq += val * val;
      rawValues.push({
        index: idx,
        val,
        tf: count,
        idf,
        term: termLookup.get(idx)!,
      });
    }

    const norm = Math.sqrt(normSq) || 1;
    const indices: number[] = [];
    const values: number[] = [];
    const terms: Array<{ term: string; tfidf: number; tf: number; idf: number }> = [];

    for (const item of rawValues) {
      const normalized = item.val / norm;
      indices.push(item.index);
      values.push(normalized);
      terms.push({
        term: item.term,
        tfidf: Number(normalized.toFixed(4)),
        tf: item.tf,
        idf: Number(item.idf.toFixed(3)),
      });
    }

    // Append structural NLP features scaled appropriately
    const baseOffset = this.idf.length;
    structural.forEach((sVal, offset) => {
      if (sVal !== 0) {
        indices.push(baseOffset + offset);
        values.push(sVal * 0.55);
      }
    });

    terms.sort((a, b) => b.tfidf - a.tfidf);

    return { indices, values, terms };
  }

  public toJSON(): SerializedTfidf {
    const vocabObj: Record<string, number> = {};
    for (const [k, v] of this.vocabulary.entries()) {
      vocabObj[k] = v;
    }
    return {
      vocabulary: vocabObj,
      idf: this.idf,
      featureNames: this.featureNames,
      numTextFeatures: this.idf.length,
    };
  }

  public static fromJSON(data: SerializedTfidf): TfidfVectorizer {
    const vec = new TfidfVectorizer();
    vec.vocabulary = new Map(Object.entries(data.vocabulary));
    vec.idf = data.idf;
    vec.featureNames = data.featureNames;
    return vec;
  }
}
