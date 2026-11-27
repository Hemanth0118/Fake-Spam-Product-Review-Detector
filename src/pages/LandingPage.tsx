import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, FileText, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../assets/BrandLogo';
import { LandingIllustration } from '../assets/LandingIllustration';

export function LandingPage({
  onGetStarted,
  onNavigateSection,
}: {
  onGetStarted: () => void;
  onNavigateSection: (section: 'dashboard' | 'detector' | 'analysis' | 'history') => void;
}) {
  return (
    <div className="min-h-screen bg-[#FFF9F3] text-[#242424] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-[#EFE2D3] sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandLogo className="w-8 h-8" />
            <span className="font-display text-base font-bold tracking-tight text-[#242424] whitespace-nowrap">
              SPAM REVIEW DETECTOR
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#555555]">
            <button
              type="button"
              onClick={() => onNavigateSection('dashboard')}
              className="hover:text-[#C86406] transition-colors whitespace-nowrap shrink-0"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('detector')}
              className="hover:text-[#C86406] transition-colors whitespace-nowrap shrink-0"
            >
              Review Detector
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('analysis')}
              className="hover:text-[#C86406] transition-colors whitespace-nowrap shrink-0"
            >
              NLP Analysis
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('history')}
              className="hover:text-[#C86406] transition-colors whitespace-nowrap shrink-0"
            >
              History
            </button>
          </nav>

          <button
            type="button"
            onClick={onGetStarted}
            className="px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]"
          >
            Get Started
          </button>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="flex-1">
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-sm font-semibold text-[#C86406] tracking-wide">
                NLP-Powered Review Verification
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#242424] leading-[1.12] [text-wrap:balance]">
                SPAM REVIEW DETECTOR
              </h1>

              <p className="font-display text-xl sm:text-2xl font-semibold text-[#C86406] [text-wrap:balance]">
                Detect Fake Reviews. Discover Genuine Opinions.
              </p>

              <p className="text-base text-[#555555] leading-relaxed max-w-xl">
                An intelligent NLP-powered platform that analyzes customer reviews, detects
                suspicious patterns, and helps identify genuine feedback.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#F28C28] hover:bg-[#DF7B17] text-white text-base font-semibold shadow-[0_8px_20px_rgba(242,140,40,0.22)] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F28C28]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('detector')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-[#E6D9CB] hover:border-[#F28C28] text-[#242424] text-base font-medium transition-colors whitespace-nowrap"
                >
                  <span>Analyze a Review</span>
                </button>
              </div>

              <div className="pt-4 border-t border-[#EFE2D3] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#777777]">
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#F28C28]" />
                  Direct Text Analysis
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#F28C28]" />
                  Tesseract OCR Image Upload
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#269B62]" />
                  TF-IDF + Calibrated ML
                </span>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <LandingIllustration />
            </div>
          </div>
        </section>

        {/* Core Workflow Overview */}
        <section className="border-t border-[#EFE2D3] bg-white">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl font-bold text-[#242424]">
                Transparent End-to-End NLP Workflow
              </h2>
              <p className="text-sm text-[#777777] mt-2">
                Every classification exposes the underlying text preprocessing, TF-IDF feature
                weights, sentiment breakdown, and concrete linguistic indicators.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-2xl p-6 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[#C86406]">
                  01. Input & OCR Extraction
                </span>
                <h3 className="font-display text-lg font-semibold text-[#242424]">
                  Text or Screenshot Upload
                </h3>
                <p className="text-sm text-[#555555] leading-relaxed">
                  Paste customer reviews directly or upload JPG, PNG, and WEBP screenshots.
                  Extracted OCR text remains fully editable before running classification.
                </p>
              </div>

              <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-2xl p-6 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[#C86406]">
                  02. Feature Engineering
                </span>
                <h3 className="font-display text-lg font-semibold text-[#242424]">
                  Preprocessing & TF-IDF
                </h3>
                <p className="text-sm text-[#555555] leading-relaxed">
                  Applies normalization, tokenization, stopword filtering, lemmatization, and
                  n-gram TF-IDF vectorization alongside sentiment and repetition checks.
                </p>
              </div>

              <div className="bg-[#FFF9F3] border border-[#EFE2D3] rounded-2xl p-6 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[#C86406]">
                  03. Explainable Scoring
                </span>
                <h3 className="font-display text-lg font-semibold text-[#242424]">
                  Calibrated Confidence & Reasons
                </h3>
                <p className="text-sm text-[#555555] leading-relaxed">
                  Displays Fake vs. Genuine confidence bars totaling 100%, highlights suspicious
                  phrases, verifies optional source URLs, and saves records to SQLite history.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#FFF9F3] border-t border-[#EFE2D3] py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#777777]">
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#269B62]" />
            SPAM REVIEW DETECTOR — Explainable Review Classification Platform
          </p>
          <p>Confidence scores represent estimated model probabilities, not certainty.</p>
        </div>
      </footer>
    </div>
  );
}
