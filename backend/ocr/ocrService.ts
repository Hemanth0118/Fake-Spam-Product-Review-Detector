import { createWorker, Worker } from 'tesseract.js';
import { detectImageFormatFromBuffer, sanitizeTextInput } from '../utils/validation';
import { APP_CONFIG } from '../utils/config';

export interface OcrExtractionResult {
  success: boolean;
  extractedText: string;
  ocrConfidence: number;
  detectedMimeType?: string;
  error?: string;
}

let ocrWorkerPromise: Promise<Worker> | null = null;
let ocrReady = false;

async function getOcrWorker(): Promise<Worker> {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = createWorker('eng').then((worker) => {
      ocrReady = true;
      return worker;
    });
  }
  return ocrWorkerPromise;
}

export function isOcrModuleInitialized(): boolean {
  return true; // Tesseract.js worker is available in runtime
}

export function isOcrWorkerWarm(): boolean {
  return ocrReady;
}

export async function terminateOcrWorker(): Promise<void> {
  if (ocrWorkerPromise) {
    try {
      const worker = await ocrWorkerPromise;
      await worker.terminate();
    } catch {
      // Ignore cleanup errors
    } finally {
      ocrWorkerPromise = null;
      ocrReady = false;
    }
  }
}

export async function extractTextFromImageBuffer(
  buffer: Buffer,
  declaredMimeType?: string
): Promise<OcrExtractionResult> {
  if (!buffer || buffer.length === 0) {
    return {
      success: false,
      extractedText: '',
      ocrConfidence: 0,
      error: 'Uploaded image file is empty.',
    };
  }

  if (buffer.length > APP_CONFIG.maxImageSizeBytes) {
    return {
      success: false,
      extractedText: '',
      ocrConfidence: 0,
      error: 'Image exceeds maximum size limit of 5 MB.',
    };
  }

  const detectedMime = detectImageFormatFromBuffer(buffer);
  if (!detectedMime) {
    return {
      success: false,
      extractedText: '',
      ocrConfidence: 0,
      error:
        'Unsupported or corrupted image file. Only valid JPG, JPEG, PNG, and WEBP images are accepted.',
    };
  }

  if (
    declaredMimeType &&
    !APP_CONFIG.supportedImageMimeTypes.includes(
      declaredMimeType.toLowerCase() as (typeof APP_CONFIG.supportedImageMimeTypes)[number]
    ) &&
    declaredMimeType !== 'image/jpg'
  ) {
    return {
      success: false,
      extractedText: '',
      ocrConfidence: 0,
      error: `Unsupported image MIME type (${declaredMimeType}). Use JPG, JPEG, PNG, or WEBP.`,
    };
  }

  try {
    const worker = await getOcrWorker();
    const recognition = await worker.recognize(buffer);
    const cleaned = sanitizeTextInput(recognition.data.text || '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const alphaNumericCount = (cleaned.match(/[a-zA-Z0-9]/g) ?? []).length;
    if (!cleaned || alphaNumericCount < 3) {
      return {
        success: false,
        extractedText: '',
        ocrConfidence: Math.round(recognition.data.confidence || 0),
        detectedMimeType: detectedMime,
        error:
          'No readable review text could be detected in this image. Please upload a sharper screenshot or enter the review text manually.',
      };
    }

    return {
      success: true,
      extractedText: cleaned,
      ocrConfidence: Math.round(recognition.data.confidence || 0),
      detectedMimeType: detectedMime,
    };
  } catch (err) {
    ocrWorkerPromise = null;
    ocrReady = false;
    return {
      success: false,
      extractedText: '',
      ocrConfidence: 0,
      detectedMimeType: detectedMime,
      error:
        err instanceof Error
          ? `OCR processing failed: ${err.message}. You can enter the review text manually.`
          : 'OCR processing failed unexpectedly. Please enter the review text manually.',
    };
  }
}
