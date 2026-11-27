import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, FileSearch, ShieldAlert, Sparkles } from 'lucide-react';

export function LandingIllustration() {
  return (
    <div className="relative w-full max-w-[520px] mx-auto select-none">
      {/* Subtle orange radial aura */}
      <div
        className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-[#FFF1E3] via-[#FFF9F3] to-white opacity-90 -z-10"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#EFE2D3] rounded-2xl shadow-[0_12px_36px_rgba(242,140,40,0.08)] p-6 space-y-5"
      >
        {/* Top bar of illustration card */}
        <div className="flex items-center justify-between border-b border-[#F3ECE4] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1E3] flex items-center justify-center text-[#C86406]">
              <FileSearch className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#242424]">NLP Review Scanner</p>
              <p className="text-xs text-[#777777]">TF-IDF · Sentiment · Pattern Check</p>
            </div>
          </div>
          <span className="text-xs font-mono font-medium text-[#777777] tabular-nums">
            Sample Preview
          </span>
        </div>

        {/* Simulated Review Snippet with animated highlight scan */}
        <div className="relative bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-4 overflow-hidden">
          <motion.div
            aria-hidden="true"
            initial={{ x: '-100%' }}
            animate={{ x: '220%' }}
            transition={{
              repeat: Infinity,
              repeatDelay: 2.2,
              duration: 1.8,
              ease: 'easeInOut',
            }}
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#F28C28]/15 to-transparent pointer-events-none"
          />
          <p className="text-xs font-medium text-[#777777] mb-1.5">Submitted Review Text</p>
          <p className="text-sm text-[#242424] leading-relaxed">
            “<span className="bg-[#E53935]/12 text-[#B71C1C] px-1 rounded">BEST PRODUCT EVER!!</span>{' '}
            <span className="bg-[#E53935]/12 text-[#B71C1C] px-1 rounded">Buy now</span> before it
            sells out! Use{' '}
            <span className="bg-[#E53935]/12 text-[#B71C1C] px-1 rounded">promo code</span> for{' '}
            <span className="bg-[#E53935]/12 text-[#B71C1C] px-1 rounded">guaranteed results</span>!”
          </p>
        </div>

        {/* Animated confidence comparison */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-medium text-[#242424]">
                <ShieldAlert className="w-3.5 h-3.5 text-[#E53935]" />
                Fake / Spam Confidence
              </span>
              <span className="font-mono font-semibold text-[#E53935] tabular-nums">86%</span>
            </div>
            <div className="h-2.5 w-full bg-[#F5F0EA] rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 0.86 }}
                transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                style={{ originX: 0 }}
                className="h-full bg-[#E53935] rounded-full"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-medium text-[#242424]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#269B62]" />
                Genuine / Human Confidence
              </span>
              <span className="font-mono font-semibold text-[#269B62] tabular-nums">14%</span>
            </div>
            <div className="h-2.5 w-full bg-[#F5F0EA] rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 0.14 }}
                transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                style={{ originX: 0 }}
                className="h-full bg-[#269B62] rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Grounded Pattern Indicators */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-3">
            <p className="text-xs font-semibold text-[#242424] mb-1">NLP Pipeline</p>
            <p className="text-xs text-[#777777]">Tokenization · Lemmatization · TF-IDF</p>
          </div>
          <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-3">
            <p className="text-xs font-semibold text-[#242424] mb-1">Explainable Output</p>
            <p className="text-xs text-[#777777]">Highlighted triggers & source check</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
