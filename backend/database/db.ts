import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FullReviewAnalysis } from '../ml/trainer';

export interface SourceInfoRecord {
  providedUrl: string | null;
  platformName: string | null;
  productName: string | null;
  status: 'user_provided_verified' | 'user_provided_unverified' | 'not_provided';
  fetchedTitle: string | null;
  fetchedSnippet: string | null;
  textOverlapPercent: number | null;
  verificationNote: string;
}

export interface SavedReviewRecord {
  id: string;
  reviewText: string;
  inputType: 'Text' | 'Image';
  classification: FullReviewAnalysis['classification'];
  fakeConfidence: number;
  genuineConfidence: number;
  sourceUrl: string | null;
  platformName: string | null;
  productName: string | null;
  sourceInfo: SourceInfoRecord;
  analysis: FullReviewAnalysis;
  createdAt: string;
}

export interface HistoryFilterOptions {
  search?: string;
  classification?: 'all' | 'fake' | 'genuine' | 'uncertain';
  fromDate?: string;
  toDate?: string;
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'spam_reviews.sqlite');

let dbInstance: Database.Database | null = null;

export function getDb(customPath?: string): Database.Database {
  if (dbInstance && !customPath) {
    return dbInstance;
  }
  const targetPath = customPath || DB_PATH;
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new Database(targetPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      review_text TEXT NOT NULL,
      input_type TEXT NOT NULL CHECK(input_type IN ('Text', 'Image')),
      classification TEXT NOT NULL,
      fake_confidence INTEGER NOT NULL,
      genuine_confidence INTEGER NOT NULL,
      source_url TEXT,
      platform_name TEXT,
      product_name TEXT,
      source_info_json TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reviews_classification ON reviews(classification);
  `);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export function generateReviewId(): string {
  const short = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REV-${short}`;
}

export function saveReviewAnalysis(
  params: {
    reviewText: string;
    inputType: 'Text' | 'Image';
    sourceInfo: SourceInfoRecord;
    analysis: FullReviewAnalysis;
  },
  dbOverride?: Database.Database
): SavedReviewRecord {
  const db = dbOverride || getDb();
  const id = generateReviewId();
  const createdAt = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO reviews (
      id, review_text, input_type, classification,
      fake_confidence, genuine_confidence,
      source_url, platform_name, product_name,
      source_info_json, analysis_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    params.reviewText,
    params.inputType,
    params.analysis.classification,
    params.analysis.fakeConfidence,
    params.analysis.genuineConfidence,
    params.sourceInfo.providedUrl,
    params.sourceInfo.platformName,
    params.sourceInfo.productName,
    JSON.stringify(params.sourceInfo),
    JSON.stringify(params.analysis),
    createdAt
  );

  return {
    id,
    reviewText: params.reviewText,
    inputType: params.inputType,
    classification: params.analysis.classification,
    fakeConfidence: params.analysis.fakeConfidence,
    genuineConfidence: params.analysis.genuineConfidence,
    sourceUrl: params.sourceInfo.providedUrl,
    platformName: params.sourceInfo.platformName,
    productName: params.sourceInfo.productName,
    sourceInfo: params.sourceInfo,
    analysis: params.analysis,
    createdAt,
  };
}

interface RawReviewRow {
  id: string;
  review_text: string;
  input_type: 'Text' | 'Image';
  classification: FullReviewAnalysis['classification'];
  fake_confidence: number;
  genuine_confidence: number;
  source_url: string | null;
  platform_name: string | null;
  product_name: string | null;
  source_info_json: string;
  analysis_json: string;
  created_at: string;
}

function hydrateRow(row: RawReviewRow): SavedReviewRecord {
  return {
    id: row.id,
    reviewText: row.review_text,
    inputType: row.input_type,
    classification: row.classification,
    fakeConfidence: row.fake_confidence,
    genuineConfidence: row.genuine_confidence,
    sourceUrl: row.source_url,
    platformName: row.platform_name,
    productName: row.product_name,
    sourceInfo: JSON.parse(row.source_info_json),
    analysis: JSON.parse(row.analysis_json),
    createdAt: row.created_at,
  };
}

export function listReviewHistory(
  filters: HistoryFilterOptions = {},
  dbOverride?: Database.Database
): SavedReviewRecord[] {
  const db = dbOverride || getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    conditions.push(
      '(review_text LIKE ? OR id LIKE ? OR COALESCE(source_url, \'\') LIKE ? OR COALESCE(product_name, \'\') LIKE ?)'
    );
    params.push(q, q, q, q);
  }

  if (filters.classification && filters.classification !== 'all') {
    if (filters.classification === 'fake') {
      conditions.push("classification = 'LIKELY FAKE / SPAM'");
    } else if (filters.classification === 'genuine') {
      conditions.push("classification = 'LIKELY GENUINE / HUMAN'");
    } else if (filters.classification === 'uncertain') {
      conditions.push("classification = 'UNCERTAIN — MANUAL REVIEW'");
    }
  }

  if (filters.fromDate && filters.fromDate.trim()) {
    conditions.push('date(created_at) >= date(?)');
    params.push(filters.fromDate.trim());
  }

  if (filters.toDate && filters.toDate.trim()) {
    conditions.push('date(created_at) <= date(?)');
    params.push(filters.toDate.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT * FROM reviews ${whereClause} ORDER BY created_at DESC LIMIT 250`;
  const rows = db.prepare(sql).all(...params) as RawReviewRow[];
  return rows.map(hydrateRow);
}

export function getReviewById(
  id: string,
  dbOverride?: Database.Database
): SavedReviewRecord | null {
  const db = dbOverride || getDb();
  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as RawReviewRow | undefined;
  return row ? hydrateRow(row) : null;
}

export function updateReviewAnalysis(
  id: string,
  analysis: FullReviewAnalysis,
  dbOverride?: Database.Database
): SavedReviewRecord | null {
  const db = dbOverride || getDb();
  const stmt = db.prepare(`
    UPDATE reviews
    SET classification = ?, fake_confidence = ?, genuine_confidence = ?, analysis_json = ?
    WHERE id = ?
  `);
  const info = stmt.run(
    analysis.classification,
    analysis.fakeConfidence,
    analysis.genuineConfidence,
    JSON.stringify(analysis),
    id
  );
  if (info.changes === 0) return null;
  return getReviewById(id, db);
}

export function deleteReviewById(id: string, dbOverride?: Database.Database): boolean {
  const db = dbOverride || getDb();
  const info = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  return info.changes > 0;
}

export function clearAllHistory(dbOverride?: Database.Database): number {
  const db = dbOverride || getDb();
  const info = db.prepare('DELETE FROM reviews').run();
  return info.changes;
}

export function getDashboardStats(dbOverride?: Database.Database) {
  const db = dbOverride || getDb();
  const totals = db
    .prepare(
      `
      SELECT
        COUNT(*) as totalReviews,
        SUM(CASE WHEN classification = 'LIKELY FAKE / SPAM' THEN 1 ELSE 0 END) as fakeCount,
        SUM(CASE WHEN classification = 'LIKELY GENUINE / HUMAN' THEN 1 ELSE 0 END) as genuineCount,
        SUM(CASE WHEN classification = 'UNCERTAIN — MANUAL REVIEW' THEN 1 ELSE 0 END) as uncertainCount,
        SUM(CASE WHEN input_type = 'Text' THEN 1 ELSE 0 END) as textCount,
        SUM(CASE WHEN input_type = 'Image' THEN 1 ELSE 0 END) as imageCount,
        AVG(fake_confidence) as avgFakeConfidence,
        AVG(genuine_confidence) as avgGenuineConfidence
      FROM reviews
    `
    )
    .get() as {
    totalReviews: number;
    fakeCount: number | null;
    genuineCount: number | null;
    uncertainCount: number | null;
    textCount: number | null;
    imageCount: number | null;
    avgFakeConfidence: number | null;
    avgGenuineConfidence: number | null;
  };

  const dailyRows = db
    .prepare(
      `
      SELECT
        date(created_at) as day,
        COUNT(*) as total,
        SUM(CASE WHEN classification = 'LIKELY FAKE / SPAM' THEN 1 ELSE 0 END) as fake,
        SUM(CASE WHEN classification = 'LIKELY GENUINE / HUMAN' THEN 1 ELSE 0 END) as genuine,
        SUM(CASE WHEN classification = 'UNCERTAIN — MANUAL REVIEW' THEN 1 ELSE 0 END) as uncertain
      FROM reviews
      GROUP BY date(created_at)
      ORDER BY day ASC
      LIMIT 30
    `
    )
    .all() as Array<{
    day: string;
    total: number;
    fake: number;
    genuine: number;
    uncertain: number;
  }>;

  const recentRows = db
    .prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 6')
    .all() as RawReviewRow[];

  const confidenceBuckets = db
    .prepare(
      `
      SELECT
        SUM(CASE WHEN MAX(fake_confidence, genuine_confidence) >= 75 THEN 1 ELSE 0 END) as highConfidence,
        SUM(CASE WHEN MAX(fake_confidence, genuine_confidence) >= 60 AND MAX(fake_confidence, genuine_confidence) < 75 THEN 1 ELSE 0 END) as moderateConfidence,
        SUM(CASE WHEN MAX(fake_confidence, genuine_confidence) < 60 THEN 1 ELSE 0 END) as lowConfidence
      FROM reviews
    `
    )
    .get() as {
    highConfidence: number | null;
    moderateConfidence: number | null;
    lowConfidence: number | null;
  };

  return {
    totalReviews: totals.totalReviews ?? 0,
    fakeCount: totals.fakeCount ?? 0,
    genuineCount: totals.genuineCount ?? 0,
    uncertainCount: totals.uncertainCount ?? 0,
    textCount: totals.textCount ?? 0,
    imageCount: totals.imageCount ?? 0,
    avgFakeConfidence: totals.avgFakeConfidence ? Math.round(totals.avgFakeConfidence) : 0,
    avgGenuineConfidence: totals.avgGenuineConfidence ? Math.round(totals.avgGenuineConfidence) : 0,
    confidenceDistribution: {
      high: confidenceBuckets.highConfidence ?? 0,
      moderate: confidenceBuckets.moderateConfidence ?? 0,
      low: confidenceBuckets.lowConfidence ?? 0,
    },
    dailyActivity: dailyRows,
    recentAnalyses: recentRows.map(hydrateRow),
  };
}
