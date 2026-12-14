/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { DEFAULT_WEBSITE_COPY } from '../../../services/websiteCopy/websiteCopy.service';
import { CtaSectionCopy } from '../../../types/websiteCopy';
import {
  FestiveBellsAndSprig,
  FestiveChristmasTree,
  FestiveGiftCluster,
  FestiveHangingOrnaments,
  FestiveSnowfall,
  FestiveStringLights,
} from '../../../components/festive';

interface CTASectionProps {
  ctaContent?: CtaSectionCopy;
}

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

function AnglicanCrossMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v18" />
      <path d="M7.5 8.5h9" />
      <circle cx="12" cy="12" r="9.5" />
    </svg>
  );
}

const pickText = (value?: string, fallback = ''): string => {
  if (value && value.trim().length > 0) return value;
  return fallback && fallback.trim().length > 0 ? fallback : '';
};

export default function CTASection({ ctaContent }: CTASectionProps = {}) {
  const { cta: fallbackCta } = useWebsiteCopy();
  const rawCta = ctaContent ?? fallbackCta;
  const shouldReduceMotion = useReducedMotion();

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  const heading = pickText(rawCta?.heading, DEFAULT_WEBSITE_COPY.cta.heading);
  const text = pickText(rawCta?.text, DEFAULT_WEBSITE_COPY.cta.text);
  const ctaButtonText = pickText(rawCta?.ctaButtonText, DEFAULT_WEBSITE_COPY.cta.ctaButtonText);

  const headingLines = heading.split('\n').filter((line) => line.trim().length > 0);
  const textParagraphs = text.split('\n\n').filter((p) => p.trim().length > 0);

  const handleVisitClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    const visitEl =
      document.querySelector('[data-section-id="visit"]') ||
      document.getElementById('visit');
    if (visitEl) {
      event.preventDefault();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      visitEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, []);

  return (
    <section
      id="cta"
      data-section-id="cta"
      aria-labelledby="cta-heading"
      className="scroll-mt-20 bg-[#430411] text-[#FFFFFF] pt-20 pb-28 sm:py-24 lg:py-32 relative overflow-x-clip border-t border-[#5B0617]"
    >
      {/* Subtle architectural inset rule */}
      <div className="pointer-events-none absolute inset-4 sm:inset-8 border border-[#B99A68]/15 rounded-[2px] z-0" aria-hidden="true" />

      {/* Festive seasonal stage framing */}
      <FestiveSnowfall intensity="subtle" className="absolute inset-0 z-[1]" />
      <FestiveStringLights
        variant="dark"
        density="compact"
        className="md:hidden absolute inset-x-0 top-0 h-9 z-[5] opacity-95"
      />
      <FestiveStringLights
        variant="dark"
        density="full"
        className="hidden md:block absolute inset-x-0 top-0 h-12 z-[5] opacity-95"
      />
      <FestiveHangingOrnaments
        position="top-left"
        variant="dark"
        className="md:hidden absolute top-2 left-1 w-14 h-18 z-[5] opacity-90"
      />
      <FestiveHangingOrnaments
        position="top-right"
        variant="dark"
        className="md:hidden absolute top-2 right-1 w-14 h-18 z-[5] opacity-90"
      />
      <FestiveHangingOrnaments
        position="top-left"
        variant="dark"
        className="hidden md:block absolute top-3 sm:top-6 left-4 sm:left-8 w-24 h-28 z-[5] opacity-95"
      />
      <FestiveHangingOrnaments
        position="top-right"
        variant="dark"
        className="hidden md:block absolute top-3 sm:top-6 right-4 sm:right-8 w-24 h-28 z-[5] opacity-95"
      />
      <FestiveChristmasTree
        variant="compact"
        tone="dark"
        className="lg:hidden absolute bottom-4 left-2.5 sm:left-6 w-[70px] h-[86px] sm:w-24 sm:h-28 z-[4] opacity-92"
      />
      <FestiveGiftCluster
        tone="dark"
        className="lg:hidden absolute bottom-5 right-2.5 sm:right-6 w-[68px] h-[48px] sm:w-24 sm:h-16 z-[4] opacity-92"
      />
      <FestiveChristmasTree
        variant="scene"
        tone="dark"
        className="hidden lg:block absolute bottom-6 left-6 xl:left-14 w-44 h-52 z-[4] opacity-95"
      />
      <FestiveGiftCluster
        tone="dark"
        className="hidden lg:block absolute bottom-8 right-6 xl:right-14 w-40 h-28 z-[4] opacity-95"
      />

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
        <motion.div
          initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.48, ease: CONCEPT_A_EASE }}
          className="max-w-3xl mx-auto text-center flex flex-col items-center gap-8"
        >
          {/* Seasonal Twin Golden Bells & Holly Accent */}
          <FestiveBellsAndSprig
            variant="twin-bells"
            tone="dark"
            className="w-20 h-16 sm:w-24 sm:h-20 -mb-2 opacity-95"
          />

          {/* Editorial Register Line */}
          <div className="inline-flex items-center gap-3">
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
            <AnglicanCrossMark className="w-3.5 h-3.5 text-[#B99A68]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F3E8EA] font-medium">
              ASF FUTA · Anglican Communion
            </span>
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
          </div>

          <div className="space-y-4">
            {headingLines.length > 0 && (
              <h2
                id="cta-heading"
                className="font-sans font-bold text-[36px] sm:text-[46px] md:text-[52px] lg:text-[58px] text-[#FFFFFF] leading-[1.08] tracking-[-0.03em]"
                style={{ textWrap: 'balance' }}
              >
                {headingLines.map((line, idx) => (
                  <React.Fragment key={idx}>
                    {line}
                    {idx < headingLines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </h2>
            )}

            <div className="flex items-center justify-center gap-2 pt-1" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#5B0617]" />
              <span className="h-[2px] w-4 bg-[#B99A68]" />
              <span className="h-[2px] w-12 bg-[#5B0617]" />
            </div>
          </div>

          {textParagraphs.length > 0 && (
            <div className="font-body-reading text-[17px] sm:text-[19px] lg:text-[20px] text-[#F3E8EA]/90 leading-[1.7] max-w-[56ch] space-y-3">
              {textParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )}

          {/* Action Button Pair: Primary Portal CTA + Verified Anchor Secondary CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-2 w-full max-w-md">
            {ctaButtonText && (
              <Link
                to="/portal"
                data-testid="cta-portal-button"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 min-h-[48px] px-8 py-3.5 rounded-[4px] bg-[#FFFFFF] hover:bg-[#F3E8EA] text-[#430411] font-sans text-[15px] font-bold tracking-[-0.01em] transition-colors duration-150 shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
              >
                <span>{ctaButtonText}</span>
                <ArrowRight
                  className={
                    shouldReduceMotion
                      ? 'w-4 h-4 text-[#5B0617]'
                      : 'w-4 h-4 text-[#5B0617] transition-transform duration-150 group-hover:translate-x-0.5'
                  }
                  aria-hidden="true"
                />
              </Link>
            )}

            <a
              href="#visit"
              onClick={handleVisitClick}
              data-testid="cta-visit-button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3.5 rounded-[4px] bg-transparent hover:bg-white/10 text-[#FFFFFF] border border-[#FFFFFF]/25 font-sans text-[14.5px] font-semibold tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
            >
              <span>Review Visit Information</span>
            </a>
          </div>

          <div className="pt-6 border-t border-[#FFFFFF]/15 flex flex-col items-center gap-1.5 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B99A68]">
              Christ at the Centre · Campus Fellowship
            </p>
            <p className="font-sans text-[13px] text-[#F3E8EA]/70">
              Federal University of Technology, Akure, Ondo State, Nigeria
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
