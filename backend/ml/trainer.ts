import fs from 'node:fs';
import path from 'node:path';
import { loadAndSplitDataset } from './dataset_loader';
import {
  analyzeSentiment,
  extractSpamPatterns,
  preprocessText,
  PreprocessingResult,
  SentimentResult,
  SpamPatternObservation,
} from '../services/nlpPipeline';
import { ClassificationMetrics, evaluateBinaryPredictions, LinearSpamClassifier, SerializedLinearModel } from './classifiers';
import { ExplanationResult, generateExplanation } from './explainer';
import { SerializedTfidf, TfidfVectorizer } from './tfidf';

export interface ModelEvaluationSummary {
  evaluated: boolean;
  datasetMode: string;
  selectedAlgorithm: 'LogisticRegression' | 'LinearSVM';
  trainedAt: string;
  datasetStats: {
    totalOriginal: number;
    totalDeduplicated: number;
    duplicatesRemoved: number;
    trainSize: number;
    validationSize: number;
    testSize: number;
    vocabularySize: number;
  };
  validationComparison: {
    logisticRegression: ClassificationMetrics;
    linearSvm: ClassificationMetrics;
  };
  testMetrics: ClassificationMetrics;
}

interface TrainedArtifact {
  vectorizer: SerializedTfidf;
  model: SerializedLinearModel;
  evaluation: ModelEvaluationSummary;
}

export interface FullReviewAnalysis {
  classification: ExplanationResult['classification'];
  fakeConfidence: number;
  genuineConfidence: number;
  confidenceMode: string;
  confidenceLevelText: string;
  preprocessing: PreprocessingResult;
  sentiment: SentimentResult;
  patterns: SpamPatternObservation;
  tfidfTerms: Array<{ term: string; tfidf: number; tf: number; idf: number }>;
  topContributions: Array<{ term: string; contribution: number; weight: number; tfidf: number }>;
  explanation: ExplanationResult;
  modelAlgorithm: string;
}

const ARTIFACT_PATH = path.resolve(process.cwd(), 'models', 'trained_model.json');

let cachedVectorizer: TfidfVectorizer | null = null;
let cachedModel: LinearSpamClassifier | null = null;
let cachedEvaluation: ModelEvaluationSummary | null = null;

export function trainAndEvaluateModels(forceRetrain = false): {
  vectorizer: TfidfVectorizer;
  model: LinearSpamClassifier;
  evaluation: ModelEvaluationSummary;
} {
  if (!forceRetrain && cachedVectorizer && cachedModel && cachedEvaluation) {
    return { vectorizer: cachedVectorizer, model: cachedModel, evaluation: cachedEvaluation };
  }

  if (!forceRetrain && fs.existsSync(ARTIFACT_PATH)) {
    try {
      const raw = fs.readFileSync(ARTIFACT_PATH, 'utf-8');
      const parsed: TrainedArtifact = JSON.parse(raw);
      cachedVectorizer = TfidfVectorizer.fromJSON(parsed.vectorizer);
      cachedModel = LinearSpamClassifier.fromJSON(parsed.model);
      cachedEvaluation = parsed.evaluation;
      return { vectorizer: cachedVectorizer, model: cachedModel, evaluation: cachedEvaluation };
    } catch {
      // Re-train cleanly if artifact is unreadable
    }
  }

  const splits = loadAndSplitDataset();
  const vectorizer = new TfidfVectorizer(2, 1500);
  // Fit TF-IDF strictly on training split (preventing any validation/test leakage)
  vectorizer.fit(splits.train.map((r) => r.text));

  const trainVectors = splits.train.map((r) => vectorizer.transformOne(r.text));
  const trainLabels = splits.train.map((r) => r.label);

  const valVectors = splits.validation.map((r) => vectorizer.transformOne(r.text));
  const valLabels = splits.validation.map((r) => r.label);

  const testVectors = splits.test.map((r) => vectorizer.transformOne(r.text));
  const testLabels = splits.test.map((r) => r.label);

  const numFeatures = vectorizer.getFeatureCount();

  // Train Model 1: Logistic Regression
  const logReg = new LinearSpamClassifier('LogisticRegression', numFeatures);
  logReg.fit(trainVectors, trainLabels, 260, 0.35, 0.002);
  logReg.calibrateTemperature(valVectors, valLabels);
  const logRegValPred = valVectors.map((v) => logReg.predictLabel(v));
  const logRegValMetrics = evaluateBinaryPredictions(logRegValPred, valLabels);

  // Train Model 2: Linear SVM
  const svm = new LinearSpamClassifier('LinearSVM', numFeatures);
  svm.fit(trainVectors, trainLabels, 260, 0.25, 0.002);
  svm.calibrateTemperature(valVectors, valLabels);
  const svmValPred = valVectors.map((v) => svm.predictLabel(v));
  const svmValMetrics = evaluateBinaryPredictions(svmValPred, valLabels);

  // Select winning model strictly using Validation F1-score (tie-break: Accuracy, then LogReg)
  const chooseSvm =
    svmValMetrics.f1Score > logRegValMetrics.f1Score ||
    (svmValMetrics.f1Score === logRegValMetrics.f1Score &&
      svmValMetrics.accuracy > logRegValMetrics.accuracy);

  const selectedModel = chooseSvm ? svm : logReg;

  // Evaluate selected model ONCE on held-out Test split
  const testPred = testVectors.map((v) => selectedModel.predictLabel(v));
  const testMetrics = evaluateBinaryPredictions(testPred, testLabels);

  const evaluation: ModelEvaluationSummary = {
    evaluated: true,
    datasetMode: `Built-in Curated Sample Dataset (${splits.totalDeduplicated} unique labeled reviews, 70/15/15 split)`,
    selectedAlgorithm: selectedModel.algorithm,
    trainedAt: new Date().toISOString(),
    datasetStats: {
      totalOriginal: splits.totalOriginal,
      totalDeduplicated: splits.totalDeduplicated,
      duplicatesRemoved: splits.duplicatesRemoved,
      trainSize: splits.train.length,
      validationSize: splits.validation.length,
      testSize: splits.test.length,
      vocabularySize: vectorizer.getTextFeatureCount(),
    },
    validationComparison: {
      logisticRegression: logRegValMetrics,
      linearSvm: svmValMetrics,
    },
    testMetrics,
  };

  const artifact: TrainedArtifact = {
    vectorizer: vectorizer.toJSON(),
    model: selectedModel.toJSON(),
    evaluation,
  };

  fs.mkdirSync(path.dirname(ARTIFACT_PATH), { recursive: true });
  fs.writeFileSync(ARTIFACT_PATH, JSON.stringify(artifact, null, 2), 'utf-8');

  cachedVectorizer = vectorizer;
  cachedModel = selectedModel;
  cachedEvaluation = evaluation;

  return { vectorizer, model: selectedModel, evaluation };
}

export function getEvaluatedModelInfo(): ModelEvaluationSummary {
  const { evaluation } = trainAndEvaluateModels(false);
  return evaluation;
}

export function analyzeReviewWithModel(rawText: string): FullReviewAnalysis {
  const { vectorizer, model } = trainAndEvaluateModels(false);
  const preprocessing = preprocessText(rawText);
  const sentiment = analyzeSentiment(rawText);
  const patterns = extractSpamPatterns(rawText, preprocessing);
  const vec = vectorizer.transformOne(rawText);

  const { fakeProb } = model.predictProbabilities(vec);

  // Very short reviews (< 5 tokens) carry high ambiguity: temper extreme logits toward uncertainty
  let adjustedFakeProb = fakeProb;
  if (patterns.wordCount <= 3 && patterns.promotionalPhrases.length === 0 && !/https?:\/\//i.test(rawText)) {
    adjustedFakeProb = 0.5 + (fakeProb - 0.5) * 0.45;
  }

  const fakeConfidence = Math.min(98, Math.max(2, Math.round(adjustedFakeProb * 100)));
  const genuineConfidence = 100 - fakeConfidence;

  const topContributions = model.getFeatureContributions(
    vec,
    (idx) => vectorizer.getFeatureName(idx),
    vectorizer.getTextFeatureCount()
  );

  const explanation = generateExplanation({
    rawText,
    fakeConfidence,
    genuineConfidence,
    prep: preprocessing,
    sentiment,
    patterns,
    topContributions,
  });

  return {
    classification: explanation.classification,
    fakeConfidence,
    genuineConfidence,
    confidenceMode: `Calibrated ${model.algorithm} Probability (Estimated Model Confidence)`,
    confidenceLevelText: explanation.confidenceLevelText,
    preprocessing,
    sentiment,
    patterns,
    tfidfTerms: vec.terms.slice(0, 14),
    topContributions: topContributions.slice(0, 12),
    explanation,
    modelAlgorithm: model.algorithm,
  };
}
