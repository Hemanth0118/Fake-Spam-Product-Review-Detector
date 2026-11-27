import { TfidfVector } from './tfidf';

export interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: {
    truePositive: number;
    falsePositive: number;
    trueNegative: number;
    falseNegative: number;
  };
  sampleCount: number;
}

export interface SerializedLinearModel {
  algorithm: 'LogisticRegression' | 'LinearSVM';
  weights: number[];
  bias: number;
  temperature: number;
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

export class LinearSpamClassifier {
  public algorithm: 'LogisticRegression' | 'LinearSVM';
  public weights: number[];
  public bias: number;
  public temperature: number;

  constructor(
    algorithm: 'LogisticRegression' | 'LinearSVM',
    numFeatures: number,
    temperature = 1.0
  ) {
    this.algorithm = algorithm;
    this.weights = new Array(numFeatures).fill(0);
    this.bias = 0;
    this.temperature = temperature;
  }

  public fit(
    vectors: TfidfVector[],
    labels: Array<0 | 1>,
    epochs = 220,
    learningRate = 0.25,
    l2Reg = 0.0025
  ): void {
    const n = vectors.length;
    if (n === 0) return;

    if (this.algorithm === 'LogisticRegression') {
      // Batch gradient descent on L2-regularized binary cross-entropy
      for (let epoch = 0; epoch < epochs; epoch++) {
        const gradW = new Array(this.weights.length).fill(0);
        let gradB = 0;

        for (let i = 0; i < n; i++) {
          const vec = vectors[i];
          const y = labels[i];
          const logit = this.decisionFunction(vec);
          const p = sigmoid(logit);
          const err = p - y;

          for (let j = 0; j < vec.indices.length; j++) {
            gradW[vec.indices[j]] += err * vec.values[j];
          }
          gradB += err;
        }

        const lr = learningRate / (1 + epoch * 0.01);
        for (let k = 0; k < this.weights.length; k++) {
          this.weights[k] -= lr * (gradW[k] / n + l2Reg * this.weights[k]);
        }
        this.bias -= lr * (gradB / n);
      }
    } else {
      // Linear SVM (L2-regularized hinge loss subgradient descent)
      const targetLabels = labels.map((y) => (y === 1 ? 1 : -1));
      for (let epoch = 0; epoch < epochs; epoch++) {
        const gradW = new Array(this.weights.length).fill(0);
        let gradB = 0;

        for (let i = 0; i < n; i++) {
          const vec = vectors[i];
          const ySigned = targetLabels[i];
          const margin = ySigned * this.decisionFunction(vec);

          if (margin < 1) {
            for (let j = 0; j < vec.indices.length; j++) {
              gradW[vec.indices[j]] += -ySigned * vec.values[j];
            }
            gradB += -ySigned;
          }
        }

        const lr = learningRate / (1 + epoch * 0.015);
        for (let k = 0; k < this.weights.length; k++) {
          this.weights[k] -= lr * (gradW[k] / n + l2Reg * 1.5 * this.weights[k]);
        }
        this.bias -= lr * (gradB / n);
      }
    }
  }

  public calibrateTemperature(valVectors: TfidfVector[], valLabels: Array<0 | 1>): void {
    // Grid-search temperature T in [0.5, 2.5] minimizing validation NLL
    let bestT = 1.0;
    let bestLoss = Infinity;

    for (let t = 0.5; t <= 2.5; t += 0.1) {
      let nll = 0;
      for (let i = 0; i < valVectors.length; i++) {
        const z = this.decisionFunction(valVectors[i]) / t;
        const p = Math.min(1 - 1e-7, Math.max(1e-7, sigmoid(z)));
        const y = valLabels[i];
        nll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      }
      if (nll < bestLoss) {
        bestLoss = nll;
        bestT = Number(t.toFixed(2));
      }
    }

    this.temperature = bestT;
  }

  public decisionFunction(vec: TfidfVector): number {
    let score = this.bias;
    for (let i = 0; i < vec.indices.length; i++) {
      const idx = vec.indices[i];
      if (idx < this.weights.length) {
        score += this.weights[idx] * vec.values[i];
      }
    }
    return score;
  }

  public predictProbabilities(vec: TfidfVector): { fakeProb: number; genuineProb: number } {
    const rawLogit = this.decisionFunction(vec);
    const calibrated = sigmoid(rawLogit / this.temperature);
    const clampedFake = Math.min(0.98, Math.max(0.02, calibrated));
    return {
      fakeProb: clampedFake,
      genuineProb: 1 - clampedFake,
    };
  }

  public predictLabel(vec: TfidfVector): 0 | 1 {
    return this.predictProbabilities(vec).fakeProb >= 0.5 ? 1 : 0;
  }

  public getFeatureContributions(
    vec: TfidfVector,
    featureNameLookup: (idx: number) => string,
    textFeatureLimit: number
  ): Array<{ term: string; contribution: number; weight: number; tfidf: number }> {
    const contributions: Array<{ term: string; contribution: number; weight: number; tfidf: number }> = [];
    for (let i = 0; i < vec.indices.length; i++) {
      const idx = vec.indices[i];
      if (idx >= textFeatureLimit) continue;
      const weight = this.weights[idx] ?? 0;
      const val = vec.values[i];
      const contribution = weight * val;
      if (Math.abs(contribution) > 0.001) {
        contributions.push({
          term: featureNameLookup(idx),
          contribution: Number(contribution.toFixed(4)),
          weight: Number(weight.toFixed(4)),
          tfidf: Number(val.toFixed(4)),
        });
      }
    }
    return contributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  }

  public toJSON(): SerializedLinearModel {
    return {
      algorithm: this.algorithm,
      weights: this.weights.map((w) => Number(w.toFixed(6))),
      bias: Number(this.bias.toFixed(6)),
      temperature: this.temperature,
    };
  }

  public static fromJSON(data: SerializedLinearModel): LinearSpamClassifier {
    const model = new LinearSpamClassifier(data.algorithm, data.weights.length, data.temperature);
    model.weights = data.weights;
    model.bias = data.bias;
    return model;
  }
}

export function evaluateBinaryPredictions(
  predicted: Array<0 | 1>,
  truth: Array<0 | 1>
): ClassificationMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (let i = 0; i < truth.length; i++) {
    const yTrue = truth[i];
    const yPred = predicted[i];
    if (yTrue === 1 && yPred === 1) tp++;
    else if (yTrue === 0 && yPred === 1) fp++;
    else if (yTrue === 0 && yPred === 0) tn++;
    else if (yTrue === 1 && yPred === 0) fn++;
  }

  const total = truth.length || 1;
  const accuracy = Number(((tp + tn) / total).toFixed(4));
  const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : 0;
  const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : 0;
  const f1Score =
    precision + recall > 0
      ? Number(((2 * precision * recall) / (precision + recall)).toFixed(4))
      : 0;

  return {
    accuracy,
    precision,
    recall,
    f1Score,
    confusionMatrix: {
      truePositive: tp,
      falsePositive: fp,
      trueNegative: tn,
      falseNegative: fn,
    },
    sampleCount: truth.length,
  };
}
