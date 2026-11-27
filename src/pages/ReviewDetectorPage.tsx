import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { apiClient, SavedReviewRecord } from '../services/apiClient';
import {
  DetectionConfidenceBarChart,
  FakeVsGenuineDonutChart,
} from '../components/Charts';
import { HighlightedReviewText } from '../components/HighlightedReviewText';
import { SourceInfoCard } from '../components/SourceInfoCard';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

export function ReviewDetectorPage({
  activeResult,
  onAnalysisComplete,
  onOpenNlpAnalysis,
}: {
  activeResult: SavedReviewRecord | null;
  onAnalysisComplete: (record: SavedReviewRecord) => void;
  onOpenNlpAnalysis: () => void;
}) {
  const [mode, setMode] = useState<'text' | 'image'>('text');

  // Mode A: Text state
  const [textInput, setTextInput] = useState('');

  // Mode B: Image + OCR state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [ocrDone, setOcrDone] = useState(false);

  // Optional Source Information
  const [sourceUrl, setSourceUrl] = useState('');
  const [platformName, setPlatformName] = useState('');
  const [productName, setProductName] = useState('');

  // Submission state
  const [analyzing, setAnalyzing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validateAndAttachFile = (file: File) => {
    setOcrError(null);
    setFormError(null);
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXT.some((ext) => lowerName.endsWith(ext));
    const validMime = !file.type || ALLOWED_MIME.includes(file.type.toLowerCase());

    if (!validExt || !validMime) {
      setOcrError('Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP file.');
      return;
    }

    if (file.size === 0) {
      setOcrError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setOcrError('Image file exceeds the 5 MB maximum size limit.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setExtractedText('');
    setOcrConfidence(null);
    setOcrDone(false);
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractedText('');
    setOcrConfidence(null);
    setOcrDone(false);
    setOcrError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExtractOcr = async () => {
    if (!selectedFile) {
      setOcrError('Please upload an image containing a review first.');
      return;
    }
    setOcrLoading(true);
    setOcrError(null);
    setFormError(null);
    try {
      const res = await apiClient.extractOcrText(selectedFile);
      setExtractedText(res.extractedText);
      setOcrConfidence(res.ocrConfidence);
      setOcrDone(true);
    } catch (err) {
      setOcrDone(true); // Allow user to type manually right in the extracted box
      setOcrError(
        err instanceof Error
          ? err.message
          : 'OCR text extraction failed. You may enter the review text manually below.'
      );
    } finally {
      setOcrLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setFormError(null);
    const content = mode === 'text' ? textInput : extractedText;
    const trimmed = content.trim();

    if (!trimmed) {
      setFormError(
        mode === 'text'
          ? 'Please enter or paste a review before analyzing.'
          : 'Please extract or enter the review text before analyzing.'
      );
      return;
    }

    if (trimmed.length < 3) {
      setFormError('Review text is too short. Please enter at least 3 characters.');
      return;
    }

    if (trimmed.length > 5000) {
      setFormError('Review text cannot exceed 5,000 characters.');
      return;
    }

    if (sourceUrl.trim()) {
      try {
        const u = new URL(sourceUrl.trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          setFormError('Source URL must start with https:// or http://.');
          return;
        }
      } catch {
        setFormError('Please enter a valid source URL (e.g., https://example.com/product/review).');
        return;
      }
    }

    setAnalyzing(true);
    try {
      const saved = await apiClient.analyzeReview({
        reviewText: trimmed,
        inputType: mode === 'image' ? 'Image' : 'Text',
        sourceUrl: sourceUrl.trim() || undefined,
        platformName: platformName.trim() || undefined,
        productName: productName.trim() || undefined,
      });
      onAnalysisComplete(saved);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to analyze review.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242424] tracking-tight">
            Analyze Your Review
          </h1>
          <p className="text-sm text-[#777777] mt-1">
            Submit text directly or upload a review screenshot for OCR extraction and ML spam
            detection.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 bg-[#FFF1E3] border border-[#EFE2D3] rounded-xl shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              setMode('text');
              setFormError(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'text'
                ? 'bg-white text-[#242424] shadow-xs'
                : 'text-[#777777] hover:text-[#242424]'
            }`}
          >
            <FileText className="w-4 h-4 text-[#F28C28]" />
            <span>Text Review Input</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('image');
              setFormError(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'image'
                ? 'bg-white text-[#242424] shadow-xs'
                : 'text-[#777777] hover:text-[#242424]'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-[#F28C28]" />
            <span>Image Review Upload</span>
          </button>
        </div>
      </div>

      {/* Input Card */}
      <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-6">
        {mode === 'text' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="review-textarea" className="text-sm font-semibold text-[#242424]">
                Product or Service Review
              </label>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setTextInput(
                      'BEST PRODUCT EVER!! Buy now before it sells out! Use promo code SAVE50 for 100% guaranteed results!!'
                    )
                  }
                  className="text-[#C86406] hover:underline font-medium"
                >
                  Load Spam Example
                </button>
                <span className="text-[#D2C2B0]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setTextInput(
                      'Used this ceramic pour-over dripper every morning for three weeks. It drains smoothly in about two minutes for a 300ml cup, though the handle gets slightly warm if pre-rinsed with boiling water.'
                    )
                  }
                  className="text-[#269B62] hover:underline font-medium"
                >
                  Load Genuine Example
                </button>
              </div>
            </div>

            <textarea
              id="review-textarea"
              rows={6}
              maxLength={5000}
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Paste your product or service review here..."
              className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] px-4 py-3 text-sm text-[#242424] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white transition-colors"
            />

            <div className="flex items-center justify-between text-xs text-[#777777]">
              <span className="font-mono tabular-nums">{textInput.length} / 5000 characters</span>
              {textInput.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTextInput('');
                    setFormError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[#777777] hover:text-[#E53935] font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {!selectedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) validateAndAttachFile(dropped);
                }}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${
                  isDragging
                    ? 'border-[#F28C28] bg-[#FFF1E3]/60'
                    : 'border-[#E6D9CB] bg-[#FFF9F3]'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FFF1E3] text-[#C86406] flex items-center justify-center mx-auto mb-3">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#242424]">
                  Drag and drop a review screenshot here
                </p>
                <p className="text-xs text-[#777777] mt-1">
                  Supported formats: JPG, JPEG, PNG, WEBP · Max size 5 MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) validateAndAttachFile(file);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E6D9CB] hover:border-[#F28C28] text-xs font-semibold text-[#242424] transition-colors"
                >
                  Browse Files
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-5 bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-3 space-y-3">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Uploaded review preview"
                      className="w-full max-h-60 object-contain rounded-lg bg-white"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-[#555555] font-medium">{selectedFile.name}</span>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 text-[#E53935] hover:underline font-medium shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Image</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleExtractOcr}
                    disabled={ocrLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {ocrLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Extracting Review Text...</span>
                      </>
                    ) : (
                      <span>Extract Review Text</span>
                    )}
                  </button>
                </div>

                <div className="md:col-span-7 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="extracted-ocr-text"
                      className="text-sm font-semibold text-[#242424]"
                    >
                      Extracted Review Text (Editable)
                    </label>
                    {ocrConfidence !== null && (
                      <span className="text-xs font-mono text-[#777777] tabular-nums">
                        OCR Confidence: {ocrConfidence}%
                      </span>
                    )}
                  </div>
                  <textarea
                    id="extracted-ocr-text"
                    rows={6}
                    maxLength={5000}
                    value={extractedText}
                    onChange={(e) => {
                      setExtractedText(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={
                      ocrDone
                        ? 'Edit the extracted text or enter the review manually...'
                        : 'Click "Extract Review Text" to run Tesseract OCR on your uploaded image...'
                    }
                    className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] px-4 py-3 text-sm text-[#242424] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white transition-colors"
                  />
                  <p className="text-xs text-[#777777]">
                    You can correct any OCR typos before clicking Analyze Review.
                  </p>
                </div>
              </div>
            )}

            {ocrError && (
              <div className="bg-[#E53935]/8 border border-[#E53935]/30 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#B71C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{ocrError}</span>
              </div>
            )}
          </div>
        )}

        {/* Optional Source Metadata */}
        <div className="border-t border-[#F3ECE4] pt-5 space-y-3">
          <p className="text-xs font-semibold text-[#777777]">
            Optional Source Information (Never fabricated if omitted)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="source-url" className="block text-xs text-[#555555] mb-1">
                Original Review URL
              </label>
              <input
                id="source-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.com/product-review"
                className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] px-3 py-2 text-xs text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="platform-name" className="block text-xs text-[#555555] mb-1">
                Website or Platform Name
              </label>
              <input
                id="platform-name"
                type="text"
                maxLength={100}
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                placeholder="e.g., Retail Storefront"
                className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] px-3 py-2 text-xs text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="product-name" className="block text-xs text-[#555555] mb-1">
                Product Name
              </label>
              <input
                id="product-name"
                type="text"
                maxLength={140}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Ceramic Pour-Over Dripper"
                className="w-full rounded-xl border border-[#E6D9CB] bg-[#FFF9F3] px-3 py-2 text-xs text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F28C28] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {formError && (
          <div className="bg-[#E53935]/8 border border-[#E53935]/30 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#B71C1C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || (mode === 'image' && !extractedText.trim())}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running NLP Pipeline...</span>
              </>
            ) : (
              <span>Analyze Review</span>
            )}
          </button>
        </div>
      </div>

      {/* DETECTION RESULTS */}
      {activeResult && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#F3ECE4] pb-4">
              <div>
                <p className="text-xs font-mono font-semibold text-[#777777]">
                  REVIEW DETECTION RESULT · {activeResult.id}
                </p>
                <h2
                  className={`font-display text-2xl font-bold mt-1 ${
                    activeResult.classification === 'LIKELY FAKE / SPAM'
                      ? 'text-[#E53935]'
                      : activeResult.classification === 'LIKELY GENUINE / HUMAN'
                        ? 'text-[#269B62]'
                        : 'text-[#C86406]'
                  }`}
                >
                  Classification: {activeResult.classification}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenNlpAnalysis}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF1E3] hover:bg-[#FFE3C7] text-[#B85804] text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <span>Open Detailed NLP Analysis</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Confidence Bars + Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-[#242424] flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-[#E53935]" />
                      Fake / Spam Confidence
                    </span>
                    <span className="font-mono font-bold text-[#E53935] tabular-nums">
                      {activeResult.fakeConfidence}%
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#F5EDE4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E53935] rounded-full transition-all duration-500"
                      style={{ width: `${activeResult.fakeConfidence}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-[#242424] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#269B62]" />
                      Genuine / Human Confidence
                    </span>
                    <span className="font-mono font-bold text-[#269B62] tabular-nums">
                      {activeResult.genuineConfidence}%
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#F5EDE4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#269B62] rounded-full transition-all duration-500"
                      style={{ width: `${activeResult.genuineConfidence}%` }}
                    />
                  </div>
                </div>

                <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#242424]">
                    {activeResult.analysis.confidenceLevelText}
                  </p>
                  <p className="text-xs text-[#777777] leading-relaxed">
                    Note: {activeResult.analysis.confidenceMode}. Confidence scores total 100% and
                    estimate likelihood from learned patterns rather than guaranteeing authenticity or
                    representing overall model accuracy.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-3">
                <p className="text-xs font-semibold text-[#777777] text-center mb-1">
                  Confidence Split
                </p>
                <FakeVsGenuineDonutChart
                  fakeValue={activeResult.fakeConfidence}
                  genuineValue={activeResult.genuineConfidence}
                  unit="%"
                />
              </div>

              <div className="lg:col-span-3">
                <p className="text-xs font-semibold text-[#777777] text-center mb-1">
                  Confidence Comparison
                </p>
                <DetectionConfidenceBarChart
                  fakeConfidence={activeResult.fakeConfidence}
                  genuineConfidence={activeResult.genuineConfidence}
                />
              </div>
            </div>

            {/* Highlighted Review Text */}
            <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-xl p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#777777]">
                  Analyzed Review Text (Suspicious Words & Phrases Highlighted)
                </p>
                <span className="text-xs font-mono text-[#777777]">
                  Input: {activeResult.inputType}
                </span>
              </div>
              <HighlightedReviewText
                text={activeResult.reviewText}
                highlightedPhrases={activeResult.analysis.explanation.highlightedPhrases}
              />
            </div>

            {/* Compulsory Dual Explanation Panels */}
            <div className="space-y-3">
              <h3 className="font-display text-lg font-bold text-[#242424]">
                Why Was This Review Classified This Way?
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-[#FFF9F3] border border-[#E53935]/25 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#E53935]" />
                    <h4 className="font-display text-sm font-bold text-[#B71C1C]">
                      Why It Appears Fake
                    </h4>
                  </div>
                  {activeResult.analysis.explanation.fakeReasons.length > 0 ? (
                    <ul className="space-y-2 text-xs sm:text-sm text-[#242424] list-disc pl-4 leading-relaxed">
                      {activeResult.analysis.explanation.fakeReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#777777]">
                      No strong spam phrases, repetitive keyword stuffing, or promotional links were
                      detected in this review.
                    </p>
                  )}
                </div>

                <div className="bg-[#FFF9F3] border border-[#269B62]/25 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#269B62]" />
                    <h4 className="font-display text-sm font-bold text-[#1B6E44]">
                      Why It Appears Genuine
                    </h4>
                  </div>
                  {activeResult.analysis.explanation.genuineReasons.length > 0 ? (
                    <ul className="space-y-2 text-xs sm:text-sm text-[#242424] list-disc pl-4 leading-relaxed">
                      {activeResult.analysis.explanation.genuineReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#777777]">
                      Limited concrete usage details, balanced pros/cons, or natural product context
                      were observed in this text.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Dedicated Source Information Card */}
          <SourceInfoCard
            sourceInfo={activeResult.sourceInfo}
            inputType={activeResult.inputType}
          />
        </div>
      )}
    </div>
  );
}
