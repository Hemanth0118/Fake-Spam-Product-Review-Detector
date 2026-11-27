export const APP_CONFIG = {
  appName: 'SPAM REVIEW DETECTOR',
  subtitle: 'Detect Fake Reviews. Discover Genuine Opinions.',
  description:
    'An intelligent NLP-powered platform that analyzes customer reviews, detects suspicious patterns, and helps identify genuine feedback.',
  port: Number(process.env.PORT || 3000),
  maxReviewLength: 5000,
  minReviewLength: 3,
  maxImageSizeBytes: 5 * 1024 * 1024, // 5 MB
  supportedImageMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  supportedImageExtensions: ['.jpg', '.jpeg', '.png', '.webp'] as const,
  thresholds: {
    fakeMinPercent: 60,
    genuineMinPercent: 60, // meaning fakeMaxPercent <= 40
  },
  colors: {
    orange: '#F28C28',
    lightOrange: '#FFF1E3',
    white: '#FFFFFF',
    darkText: '#242424',
    lightBackground: '#FFF9F3',
    spamRed: '#E53935',
    genuineGreen: '#269B62',
    neutralGray: '#777777',
  },
  apiTimeoutMs: 25000,
  sourceFetchTimeoutMs: 4500,
} as const;

export type ClassificationLabel =
  | 'LIKELY FAKE / SPAM'
  | 'LIKELY GENUINE / HUMAN'
  | 'UNCERTAIN — MANUAL REVIEW';
