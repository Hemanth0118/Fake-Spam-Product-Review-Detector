import express from 'express';
import multer from 'multer';
import * as cheerio from 'cheerio';
import {
  clearAllHistory,
  deleteReviewById,
  getDashboardStats,
  getDb,
  getReviewById,
  listReviewHistory,
  saveReviewAnalysis,
  SourceInfoRecord,
  updateReviewAnalysis,
} from '../database/db';
import {
  analyzeReviewWithModel,
  getEvaluatedModelInfo,
  trainAndEvaluateModels,
} from '../ml/trainer';
import { extractTextFromImageBuffer, isOcrModuleInitialized } from '../ocr/ocrService';
import {
  computeWordOverlapSimilarity,
  sanitizeTextInput,
  validatePublicHttpUrl,
  verifyHostnamePublic,
} from '../utils/validation';
import { APP_CONFIG } from '../utils/config';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: APP_CONFIG.maxImageSizeBytes,
    files: 1,
  },
});

async function inspectSourceUrl(
  rawUrl: string | undefined,
  platformName: string | undefined,
  productName: string | undefined,
  reviewText: string
): Promise<{ sourceInfo: SourceInfoRecord; urlValidationError?: string }> {
  const cleanUrl = rawUrl ? sanitizeTextInput(rawUrl) : '';
  const cleanPlatform = platformName ? sanitizeTextInput(platformName).slice(0, 120) : null;
  const cleanProduct = productName ? sanitizeTextInput(productName).slice(0, 160) : null;

  if (!cleanUrl) {
    return {
      sourceInfo: {
        providedUrl: null,
        platformName: cleanPlatform || null,
        productName: cleanProduct || null,
        status: 'not_provided',
        fetchedTitle: null,
        fetchedSnippet: null,
        textOverlapPercent: null,
        verificationNote:
          cleanPlatform || cleanProduct
            ? 'Source URL not provided; displaying user-supplied platform/product metadata only.'
            : 'Original source not provided.',
      },
    };
  }

  const urlCheck = validatePublicHttpUrl(cleanUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl || !urlCheck.hostname) {
    return {
      sourceInfo: {
        providedUrl: cleanUrl,
        platformName: cleanPlatform || null,
        productName: cleanProduct || null,
        status: 'user_provided_unverified',
        fetchedTitle: null,
        fetchedSnippet: null,
        textOverlapPercent: null,
        verificationNote: urlCheck.error || 'Invalid URL.',
      },
      urlValidationError: urlCheck.error || 'Invalid source URL.',
    };
  }

  const isPublic = await verifyHostnamePublic(urlCheck.hostname);
  if (!isPublic) {
    return {
      sourceInfo: {
        providedUrl: urlCheck.normalizedUrl,
        platformName: cleanPlatform || null,
        productName: cleanProduct || null,
        status: 'user_provided_unverified',
        fetchedTitle: null,
        fetchedSnippet: null,
        textOverlapPercent: null,
        verificationNote: 'Host could not be verified as a public web address.',
      },
      urlValidationError: 'Source URL points to a non-public or unresolvable host.',
    };
  }

  // Attempt respectful, timeout-bounded public HTML title & visible text comparison
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), APP_CONFIG.sourceFetchTimeoutMs);

  try {
    const resp = await fetch(urlCheck.normalizedUrl, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'SpamReviewDetector/1.0 (+educational-nlp-verification)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
    });

    if (!resp.ok) {
      return {
        sourceInfo: {
          providedUrl: urlCheck.normalizedUrl,
          platformName: cleanPlatform || urlCheck.hostname,
          productName: cleanProduct || null,
          status: 'user_provided_unverified',
          fetchedTitle: null,
          fetchedSnippet: null,
          textOverlapPercent: null,
          verificationNote: `Submitted URL returned HTTP ${resp.status}. Page content could not be retrieved automatically.`,
        },
      };
    }

    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
      return {
        sourceInfo: {
          providedUrl: urlCheck.normalizedUrl,
          platformName: cleanPlatform || urlCheck.hostname,
          productName: cleanProduct || null,
          status: 'user_provided_unverified',
          fetchedTitle: null,
          fetchedSnippet: null,
          textOverlapPercent: null,
          verificationNote: 'Submitted URL did not return readable HTML/text content.',
        },
      };
    }

    const html = (await resp.text()).slice(0, 250000);
    const $ = cheerio.load(html);
    $('script, style, noscript').remove();
    const pageTitle = sanitizeTextInput($('title').first().text()).slice(0, 180) || null;
    const bodyText = sanitizeTextInput($('body').text().replace(/\s+/g, ' ')).slice(0, 5000);
    const overlap = bodyText ? computeWordOverlapSimilarity(reviewText, bodyText) : 0;

    return {
      sourceInfo: {
        providedUrl: urlCheck.normalizedUrl,
        platformName: cleanPlatform || urlCheck.hostname,
        productName: cleanProduct || null,
        status: 'user_provided_verified',
        fetchedTitle: pageTitle,
        fetchedSnippet: bodyText ? bodyText.slice(0, 220) + (bodyText.length > 220 ? '...' : '') : null,
        textOverlapPercent: overlap,
        verificationNote:
          overlap >= 45
            ? `Public page retrieved (${overlap}% vocabulary overlap with submitted review).`
            : `Public page retrieved (${overlap}% vocabulary overlap — the review may be dynamically loaded or on a different section).`,
      },
    };
  } catch {
    return {
      sourceInfo: {
        providedUrl: urlCheck.normalizedUrl,
        platformName: cleanPlatform || urlCheck.hostname,
        productName: cleanProduct || null,
        status: 'user_provided_unverified',
        fetchedTitle: null,
        fetchedSnippet: null,
        textOverlapPercent: null,
        verificationNote:
          'Source URL was recorded, but automated page retrieval timed out or was blocked by the remote site.',
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function createBackendApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize DB & ML model on startup
  getDb();
  trainAndEvaluateModels(false);

  app.get('/api/health', (_req, res) => {
    const modelInfo = getEvaluatedModelInfo();
    res.json({
      status: 'ok',
      nlpFeatures: [
        { key: 'preprocessing', label: 'Text Preprocessing', active: true, detail: 'Whitespace, URL & symbol normalization' },
        { key: 'tokenization', label: 'Tokenization', active: true, detail: 'Word & bigram tokenization' },
        { key: 'stopwords', label: 'Stopword Removal', active: true, detail: '118-term English stopword filter' },
        { key: 'lemmatization', label: 'Lemmatization', active: true, detail: 'Irregular dictionary + morphological rules' },
        { key: 'tfidf', label: 'TF-IDF Feature Extraction', active: true, detail: `${modelInfo.datasetStats.vocabularySize} n-gram features` },
        { key: 'sentiment', label: 'Sentiment Analysis', active: true, detail: 'Negation-aware polarity lexicon' },
        { key: 'classification', label: 'Spam Classification', active: true, detail: `${modelInfo.selectedAlgorithm} (calibrated)` },
        { key: 'ocr', label: 'OCR Text Extraction', active: isOcrModuleInitialized(), detail: 'Tesseract.js (JPG, PNG, WEBP)' },
      ],
    });
  });

  app.get('/api/model/metrics', (_req, res) => {
    res.json(getEvaluatedModelInfo());
  });

  app.get('/api/dashboard', (_req, res) => {
    try {
      const stats = getDashboardStats();
      const modelEvaluation = getEvaluatedModelInfo();
      res.json({
        stats,
        modelEvaluation,
        nlpStatus: [
          { name: 'Text Preprocessing', active: true, detail: 'Lowercase & symbol normalization' },
          { name: 'Tokenization', active: true, detail: 'Unigram & bigram tokens' },
          { name: 'Stopword Removal', active: true, detail: 'English stopword filtering' },
          { name: 'Lemmatization', active: true, detail: 'Morphological & irregular lemmas' },
          { name: 'TF-IDF Feature Extraction', active: true, detail: `${modelEvaluation.datasetStats.vocabularySize} fitted terms` },
          { name: 'Sentiment Analysis', active: true, detail: 'Polarity & negation scoring' },
          { name: 'Spam Classification', active: true, detail: modelEvaluation.selectedAlgorithm },
          { name: 'OCR Text Extraction', active: isOcrModuleInitialized(), detail: 'Tesseract.js engine' },
        ],
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load dashboard statistics.',
      });
    }
  });

  app.post('/api/ocr', (req, res) => {
    upload.single('image')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Image file exceeds the 5 MB size limit.' });
        }
        return res.status(400).json({ error: uploadErr.message || 'Image upload failed.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No image file was uploaded.' });
      }

      const ocrResult = await extractTextFromImageBuffer(req.file.buffer, req.file.mimetype);
      if (!ocrResult.success) {
        return res.status(422).json({
          error: ocrResult.error || 'Could not extract readable text from the image.',
          ocrConfidence: ocrResult.ocrConfidence,
        });
      }

      return res.json({
        extractedText: ocrResult.extractedText,
        ocrConfidence: ocrResult.ocrConfidence,
        detectedMimeType: ocrResult.detectedMimeType,
      });
    });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { reviewText, inputType, sourceUrl, platformName, productName } = req.body ?? {};

      if (typeof reviewText !== 'string') {
        return res.status(400).json({ error: 'Review text must be a valid string.' });
      }

      const sanitizedText = sanitizeTextInput(reviewText);
      if (!sanitizedText || sanitizedText.length < APP_CONFIG.minReviewLength) {
        return res.status(400).json({
          error: 'Please enter a review with at least 3 characters before analyzing.',
        });
      }

      if (sanitizedText.length > APP_CONFIG.maxReviewLength) {
        return res.status(400).json({
          error: `Review text exceeds maximum length of ${APP_CONFIG.maxReviewLength} characters.`,
        });
      }

      const normalizedInputType: 'Text' | 'Image' = inputType === 'Image' ? 'Image' : 'Text';

      const { sourceInfo, urlValidationError } = await inspectSourceUrl(
        sourceUrl,
        platformName,
        productName,
        sanitizedText
      );

      if (urlValidationError) {
        return res.status(400).json({ error: urlValidationError });
      }

      const analysis = analyzeReviewWithModel(sanitizedText);
      const saved = saveReviewAnalysis({
        reviewText: sanitizedText,
        inputType: normalizedInputType,
        sourceInfo,
        analysis,
      });

      return res.status(201).json(saved);
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to analyze review.',
      });
    }
  });

  app.get('/api/history', (req, res) => {
    try {
      const search = typeof req.query.q === 'string' ? req.query.q : undefined;
      const classification =
        typeof req.query.classification === 'string' &&
        ['all', 'fake', 'genuine', 'uncertain'].includes(req.query.classification)
          ? (req.query.classification as 'all' | 'fake' | 'genuine' | 'uncertain')
          : 'all';
      const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined;
      const toDate = typeof req.query.toDate === 'string' ? req.query.toDate : undefined;

      const records = listReviewHistory({ search, classification, fromDate, toDate });
      res.json({ records });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to retrieve history.',
      });
    }
  });

  app.get('/api/history/:id', (req, res) => {
    const record = getReviewById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Review analysis record not found.' });
    }
    return res.json(record);
  });

  app.post('/api/history/:id/reanalyze', (req, res) => {
    const existing = getReviewById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Review analysis record not found.' });
    }
    const updatedAnalysis = analyzeReviewWithModel(existing.reviewText);
    const updated = updateReviewAnalysis(existing.id, updatedAnalysis);
    return res.json(updated);
  });

  app.delete('/api/history/:id', (req, res) => {
    const deleted = deleteReviewById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Review analysis record not found.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  });

  app.delete('/api/history', (_req, res) => {
    const count = clearAllHistory();
    return res.json({ cleared: true, deletedCount: count });
  });

  return app;
}
