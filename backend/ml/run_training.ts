import { trainAndEvaluateModels } from './trainer';

const { evaluation } = trainAndEvaluateModels(true);

console.log('=== SPAM REVIEW DETECTOR — ML TRAINING REPORT ===');
console.log('Dataset:', evaluation.datasetMode);
console.log('Original rows:', evaluation.datasetStats.totalOriginal);
console.log('Deduplicated rows:', evaluation.datasetStats.totalDeduplicated);
console.log(
  `Splits -> Train: ${evaluation.datasetStats.trainSize}, Val: ${evaluation.datasetStats.validationSize}, Test: ${evaluation.datasetStats.testSize}`
);
console.log('TF-IDF Vocabulary Size:', evaluation.datasetStats.vocabularySize);
console.log(
  'Validation LogisticRegression:',
  evaluation.validationComparison.logisticRegression
);
console.log('Validation LinearSVM:', evaluation.validationComparison.linearSvm);
console.log('Selected Algorithm:', evaluation.selectedAlgorithm);
console.log('Held-Out Test Metrics:', evaluation.testMetrics);
