# SPAM REVIEW DETECTOR

An intelligent NLP-powered web application that classifies customer product and service reviews as **Likely Fake / Spam**, **Likely Genuine / Human**, or **Uncertain — Manual Review**, complete with calibrated confidence bars, TF-IDF feature explanations, sentiment analysis, Tesseract OCR image extraction, source URL verification, and persistent SQLite history.

## 1. Project Folder Structure

```text
spam-review-detector/
├── backend/
│   ├── api/            # Express API routes + FastAPI reference & requirements
│   ├── database/       # SQLite persistence layer (better-sqlite3)
│   ├── ml/             # TF-IDF Vectorizer, Logistic Regression, Linear SVM, Trainer
│   ├── ocr/            # Tesseract.js OCR service with magic-byte image validation
│   ├── services/       # NLP preprocessing, lemmatization, sentiment & spam patterns
│   └── utils/          # Configuration constants, sanitization, SSRF-safe URL checks
├── data/
│   ├── datasets/       # Curated labeled review dataset (reviews_dataset.json)
│   └── spam_reviews.sqlite
├── models/
│   └── trained_model.json
├── public/             # Static public assets
├── src/
│   ├── assets/         # BrandLogo SVG and animated LandingIllustration
│   ├── components/     # Sidebar, TopBar, Charts, ConfirmModal, SourceInfoCard
│   ├── pages/          # LandingPage, DashboardPage, ReviewDetectorPage, AnalysisPage, HistoryPage
│   ├── services/       # Typed REST API client
│   ├── styles/         # Global Tailwind v4 styles
│   ├── App.tsx
│   ├── AppShell.tsx
│   └── main.tsx
├── tests/              # Automated 15-test integration & leakage suite
├── docs/               # Architecture & limitation notes
├── .env.example
├── .gitignore
├── index.html
├── metadata.json
├── package.json
├── README.md
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

## 2. Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Recharts, Lucide React, Motion
- **Backend (Live Runtime):** Node.js, Express, TypeScript (`tsx`), custom TF-IDF Vectorizer + L2-regularized Logistic Regression & Linear SVM comparison with temperature-calibrated probabilities, morphological lemmatizer, negation-aware sentiment lexicon
- **Backend (Python Reference):** FastAPI + Scikit-learn training script (`backend/api/fastapi_reference.py`, `backend/ml/python_train_pipeline.py`)
- **OCR:** Tesseract.js (`eng` language model, JPG/JPEG/PNG/WEBP magic-byte validation, 5 MB limit)
- **Database:** SQLite (`better-sqlite3`, WAL mode, parameterized queries)

## 3. Installation & Running Locally

```bash
npm install
npm run train   # Trains & evaluates Logistic Regression vs Linear SVM on 70/15/15 split
npm run dev     # Starts full-stack Express + Vite server on http://localhost:3000
```

For production build:

```bash
npm run build
NODE_ENV=production npm start
```

## 4. Dataset Preparation & Model Training

1. Place labeled review records (`{"text": "...", "label": 0 | 1, "category": "..."}`) in `data/datasets/reviews_dataset.json`.
2. `backend/ml/dataset_loader.ts` normalizes and deduplicates records before performing a stratified 70% Train / 15% Validation / 15% Test split so no duplicate reviews leak across splits.
3. Run `npm run train` to fit TF-IDF strictly on the training split, compare Logistic Regression vs. Linear SVM on the validation split, calibrate temperature scaling, and evaluate once on the held-out test split.
4. For external large CSV datasets in Python, install `backend/api/requirements.txt` and run `python3 backend/ml/python_train_pipeline.py`.

## 5. Automated Testing

```bash
npm test
```

Runs `tests/run_tests.ts`, covering dataset leakage verification, all 14 functional/edge-case scenarios (genuine, spam, short, empty, spelling mistakes, emojis, repeated phrases, readable OCR PNG, blank OCR PNG, unsupported file format, missing URL, unsafe/invalid URL, SQLite persistence, and dashboard aggregation).
