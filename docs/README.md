# Documentation & Testing Notes — SPAM REVIEW DETECTOR

## 1. NLP & Machine Learning Pipeline

1. **Text Preprocessing (`backend/services/nlpPipeline.ts`)**: Whitespace normalization, URL token substitution, lowercase conversion, special character tracking, word tokenization, 118-term English stopword filtering, irregular + morphological lemmatization, and bigram generation.
2. **TF-IDF Vectorization (`backend/ml/tfidf.ts`)**: Sublinear term frequency (`1 + log(tf)`), smooth IDF fitted exclusively on the training split, L2 vector normalization, combined with 8 normalized structural spam features (promotional phrase density, suspicious keyword density, repeated word ratio, exclamation burst, uppercase word ratio, specificity markers, balanced contrast, and referral/promo cues).
3. **Classification & Calibration (`backend/ml/classifiers.ts`, `backend/ml/trainer.ts`)**: Trains both L2-regularized Logistic Regression and Linear SVM on the training split, optimizes temperature scaling on the validation split, selects the higher validation F1-score model, and evaluates once on the held-out test split.
4. **OCR Extraction (`backend/ocr/ocrService.ts`)**: Validates uploaded images by file size (<= 5 MB), MIME type, and binary magic bytes (JPG/PNG/WEBP) before running Tesseract.js recognition in memory.
5. **Source Verification (`backend/api/app.ts`, `backend/utils/validation.ts`)**: Validates public HTTP/HTTPS URLs, resolves DNS to block private/loopback/link-local IPs, and compares publicly readable HTML text against the submitted review without ever fabricating unavailable sources.

## 2. Known Limitations

- **Built-in Sample Dataset Size**: The bundled curated dataset contains 258 unique labeled reviews (180 train / 38 validation / 40 test). Expanding `data/datasets/reviews_dataset.json` with domain-specific corpora improves generalization to subtle deceptive reviews.
- **Image OCR Quality**: Very low-resolution, heavily skewed, or stylized screenshots can reduce Tesseract OCR accuracy; the UI keeps extracted text editable for user correction.
- **Dynamic Client-Rendered Review Pages**: Source URL verification inspects static HTML returned by GET requests; reviews loaded asynchronously via JavaScript on third-party sites may show lower lexical overlap.
- **Probabilistic Output**: Confidence percentages reflect statistical model likelihoods rather than proof of reviewer identity or purchase authenticity.
