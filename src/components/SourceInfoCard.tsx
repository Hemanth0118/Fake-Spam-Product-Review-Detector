import React from 'react';
import { ExternalLink, Globe, ShieldCheck, Info } from 'lucide-react';
import type { SourceInfoRecord } from '../services/apiClient';

export function SourceInfoCard({
  sourceInfo,
  inputType,
}: {
  sourceInfo: SourceInfoRecord;
  inputType: 'Text' | 'Image';
}) {
  const hasSafeHttpUrl =
    sourceInfo.providedUrl &&
    (sourceInfo.providedUrl.startsWith('https://') || sourceInfo.providedUrl.startsWith('http://'));

  return (
    <div className="bg-white border border-[#EFE2D3] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 border-b border-[#F3ECE4] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FFF1E3] text-[#C86406] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-[#242424]">
              Source Information
            </h3>
            <p className="text-xs text-[#777777]">
              Distinguishes user-submitted references from verified public page checks
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-[#777777] whitespace-nowrap">
          {sourceInfo.status === 'user_provided_verified'
            ? 'Verified Public Page'
            : sourceInfo.status === 'user_provided_unverified'
              ? 'User-Provided (Unverified)'
              : 'Source Not Available'}
        </span>
      </div>

      {sourceInfo.status === 'not_provided' && !sourceInfo.platformName && !sourceInfo.productName ? (
        <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#777777] shrink-0 mt-0.5" />
          <div className="text-sm text-[#555555] space-y-1">
            <p className="font-medium text-[#242424]">Original source not provided</p>
            <p className="text-xs text-[#777777]">
              {inputType === 'Image'
                ? 'This review was submitted via image upload without a source URL. OCR extracts visible text only and cannot identify the original website.'
                : 'No review URL, platform, or product reference was supplied for this analysis.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-[#777777]">User-Provided Source</p>
            <dl className="space-y-1.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#777777] text-xs">Platform:</dt>
                <dd className="text-[#242424] font-medium text-right">
                  {sourceInfo.platformName || 'Not specified'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#777777] text-xs">Product:</dt>
                <dd className="text-[#242424] font-medium text-right">
                  {sourceInfo.productName || 'Not specified'}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="text-[#777777] text-xs mb-1">Submitted URL:</dt>
                <dd className="break-all text-xs">
                  {hasSafeHttpUrl ? (
                    <a
                      href={sourceInfo.providedUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#C86406] hover:underline font-medium"
                    >
                      <span>{sourceInfo.providedUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[#777777]">Not provided</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-[#FFF9F3] border border-[#F2E5D7] rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck
                className={`w-4 h-4 ${
                  sourceInfo.status === 'user_provided_verified'
                    ? 'text-[#269B62]'
                    : 'text-[#777777]'
                }`}
              />
              <p className="text-xs font-semibold text-[#777777]">
                {sourceInfo.status === 'user_provided_verified'
                  ? 'Verified Accessible Source'
                  : 'Source Verification Status'}
              </p>
            </div>
            <p className="text-xs text-[#242424] leading-relaxed">{sourceInfo.verificationNote}</p>
            {sourceInfo.fetchedTitle && (
              <p className="text-xs text-[#555555]">
                <span className="font-medium text-[#242424]">Page Title:</span>{' '}
                {sourceInfo.fetchedTitle}
              </p>
            )}
            {sourceInfo.textOverlapPercent !== null && (
              <p className="text-xs font-mono text-[#242424] tabular-nums">
                Lexical overlap with page text: {sourceInfo.textOverlapPercent}%
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
