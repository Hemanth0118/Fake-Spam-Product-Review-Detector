import type { SavedReviewRecord, SourceInfoRecord } from '../../backend/database/db';
import type { FullReviewAnalysis, ModelEvaluationSummary } from '../../backend/ml/trainer';

export type { SavedReviewRecord, SourceInfoRecord, FullReviewAnalysis, ModelEvaluationSummary };

export interface NlpFeatureStatus {
  name: string;
  active: boolean;
  detail: string;
}

export interface DashboardPayload {
  stats: {
    totalReviews: number;
    fakeCount: number;
    genuineCount: number;
    uncertainCount: number;
    textCount: number;
    imageCount: number;
    avgFakeConfidence: number;
    avgGenuineConfidence: number;
    confidenceDistribution: {
      high: number;
      moderate: number;
      low: number;
    };
    dailyActivity: Array<{
      day: string;
      total: number;
      fake: number;
      genuine: number;
      uncertain: number;
    }>;
    recentAnalyses: SavedReviewRecord[];
  };
  modelEvaluation: ModelEvaluationSummary;
  nlpStatus: NlpFeatureStatus[];
}

export interface OcrResponse {
  extractedText: string;
  ocrConfidence: number;
  detectedMimeType?: string;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const apiClient = {
  async getDashboard(): Promise<DashboardPayload> {
    const res = await fetchWithTimeout('/api/dashboard');
    return parseJsonOrThrow<DashboardPayload>(res);
  },

  async extractOcrText(file: File): Promise<OcrResponse> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetchWithTimeout(
      '/api/ocr',
      {
        method: 'POST',
        body: formData,
      },
      30000
    );
    return parseJsonOrThrow<OcrResponse>(res);
  },

  async analyzeReview(payload: {
    reviewText: string;
    inputType: 'Text' | 'Image';
    sourceUrl?: string;
    platformName?: string;
    productName?: string;
  }): Promise<SavedReviewRecord> {
    const res = await fetchWithTimeout('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow<SavedReviewRecord>(res);
  },

  async getHistory(params: {
    q?: string;
    classification?: 'all' | 'fake' | 'genuine' | 'uncertain';
    fromDate?: string;
    toDate?: string;
  }): Promise<SavedReviewRecord[]> {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.classification && params.classification !== 'all') {
      search.set('classification', params.classification);
    }
    if (params.fromDate) search.set('fromDate', params.fromDate);
    if (params.toDate) search.set('toDate', params.toDate);
    const qs = search.toString();
    const res = await fetchWithTimeout(`/api/history${qs ? `?${qs}` : ''}`);
    const data = await parseJsonOrThrow<{ records: SavedReviewRecord[] }>(res);
    return data.records;
  },

  async getHistoryItem(id: string): Promise<SavedReviewRecord> {
    const res = await fetchWithTimeout(`/api/history/${encodeURIComponent(id)}`);
    return parseJsonOrThrow<SavedReviewRecord>(res);
  },

  async reanalyzeHistoryItem(id: string): Promise<SavedReviewRecord> {
    const res = await fetchWithTimeout(`/api/history/${encodeURIComponent(id)}/reanalyze`, {
      method: 'POST',
    });
    return parseJsonOrThrow<SavedReviewRecord>(res);
  },

  async deleteHistoryItem(id: string): Promise<void> {
    const res = await fetchWithTimeout(`/api/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await parseJsonOrThrow(res);
  },

  async clearHistory(): Promise<void> {
    const res = await fetchWithTimeout('/api/history', {
      method: 'DELETE',
    });
    await parseJsonOrThrow(res);
  },
};
