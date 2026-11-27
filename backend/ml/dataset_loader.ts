import fs from 'node:fs';
import path from 'node:path';

export interface LabeledReview {
  text: string;
  label: 0 | 1; // 1 = Fake / Spam, 0 = Genuine / Human
  category: string;
}

export interface DatasetSplits {
  train: LabeledReview[];
  validation: LabeledReview[];
  test: LabeledReview[];
  totalOriginal: number;
  totalDeduplicated: number;
  duplicatesRemoved: number;
}

function normalizeForDedup(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Deterministic Fisher-Yates shuffle with fixed seed for reproducible splits
function seededShuffle<T>(items: T[], seed = 20261126): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function loadAndSplitDataset(datasetPath?: string): DatasetSplits {
  const resolvedPath =
    datasetPath || path.resolve(process.cwd(), 'data', 'datasets', 'reviews_dataset.json');
  const rawJson = fs.readFileSync(resolvedPath, 'utf-8');
  const parsed: LabeledReview[] = JSON.parse(rawJson);

  // Deduplicate strictly before splitting so zero leakage exists between train/val/test
  const seen = new Set<string>();
  const uniqueReviews: LabeledReview[] = [];
  for (const row of parsed) {
    const key = normalizeForDedup(row.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueReviews.push(row);
  }

  // Stratified split: 70% Train, 15% Validation, 15% Held-out Test
  const spam = seededShuffle(uniqueReviews.filter((r) => r.label === 1), 101);
  const genuine = seededShuffle(uniqueReviews.filter((r) => r.label === 0), 202);

  const splitClass = (rows: LabeledReview[]) => {
    const trainEnd = Math.floor(rows.length * 0.7);
    const valEnd = trainEnd + Math.floor(rows.length * 0.15);
    return {
      train: rows.slice(0, trainEnd),
      val: rows.slice(trainEnd, valEnd),
      test: rows.slice(valEnd),
    };
  };

  const spamSplit = splitClass(spam);
  const genuineSplit = splitClass(genuine);

  const train = seededShuffle([...spamSplit.train, ...genuineSplit.train], 303);
  const validation = seededShuffle([...spamSplit.val, ...genuineSplit.val], 404);
  const test = seededShuffle([...spamSplit.test, ...genuineSplit.test], 505);

  return {
    train,
    validation,
    test,
    totalOriginal: parsed.length,
    totalDeduplicated: uniqueReviews.length,
    duplicatesRemoved: parsed.length - uniqueReviews.length,
  };
}
