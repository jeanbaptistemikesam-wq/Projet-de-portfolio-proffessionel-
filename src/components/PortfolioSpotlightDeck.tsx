import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Maximize2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import { optimizeCloudinaryUrl } from '../lib/validation';
import type { Language, PhotoItem } from '../types';
import { NextPhotoFingerCue, SHUTTER_EASE, ViewfinderFrame } from './PhotoMotion';

interface Props {
  lang: Language;
  photos: PhotoItem[];
  resetKey: string;
  onExpand: (index: number) => void;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 56 : -56,
    opacity: 0,
    scale: 0.985,
    clipPath:
      direction >= 0
        ? 'inset(0% 0% 0% 8% round 4px)'
        : 'inset(0% 8% 0% 0% round 4px)',
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    clipPath: 'inset(0% 0% 0% 0% round 4px)',
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -56 : 56,
    opacity: 0,
    scale: 0.985,
    clipPath:
      direction >= 0
        ? 'inset(0% 8% 0% 0% round 4px)'
        : 'inset(0% 0% 0% 8% round 4px)',
  }),
};

export function PortfolioSpotlightDeck({ lang, photos, resetKey, onExpand }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const t = UI_TEXT[lang].portfolioDeck;

  useEffect(() => {
    setActiveIndex(0);
    setDirection(1);
  }, [resetKey]);

  if (photos.length === 0) return null;

  const safeIndex = activeIndex % photos.length;
  const nextIndex = (safeIndex + 1) % photos.length;
  const current = photos[safeIndex];
  const nextPhoto = photos[nextIndex];
  const hasMultiple = photos.length > 1;

  const goNext = () => {
    if (!hasMultiple) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % photos.length);
  };

  const goPrev = () => {
    if (!hasMultiple) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const currentTitle = lang === 'fr' ? current.titleFr : current.titleEn;
  const currentDesc = lang === 'fr' ? current.descriptionFr : current.descriptionEn;
  const nextTitle = lang === 'fr' ? nextPhoto.titleFr : nextPhoto.titleEn;
  const progressPct = ((safeIndex + 1) / photos.length) * 100;

  return (
    <div
      aria-label={t.heading}
      className="rounded-md border border-[#163832] bg-[#051F20]/70 p-4 sm:p-6 md:p-8 space-y-6"
    >
      {/* Top rail metadata */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#163832] pb-4">
        <div className="flex items-center gap-3 text-xs text-[#8EB69B]">
          <span className="tracking-[0.12em] uppercase">{t.heading}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#DAF1DE]">
            {String(safeIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasMultiple && (
            <button
              type="button"
              onClick={goPrev}
              aria-label={t.prevHint}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded border border-[#163832] bg-[#0A0A0A]/60 text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#0B2B26] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onExpand(safeIndex)}
            aria-label={t.expand}
            className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded border border-[#163832] bg-[#0A0A0A]/60 text-xs font-medium text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#0B2B26] transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.expand}</span>
          </button>
        </div>
      </div>

      {/* Main deck layout: active photo + next preview card with pointing finger cue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Active photo frame */}
        <div className={hasMultiple ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <div className="relative">
            <ViewfinderFrame
              className="relative aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden rounded-sm border border-[#163832] bg-[#0A0A0A]"
              accentClass="border-[#DAF1DE]/70"
            >
              <button
                type="button"
                onClick={hasMultiple ? goNext : () => onExpand(safeIndex)}
                aria-label={hasMultiple ? t.clickToAdvance : t.expand}
                className="group relative w-full h-full block cursor-pointer focus-visible:outline-[#8EB69B]"
              >
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.img
                    key={current.id}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.48, ease: SHUTTER_EASE }}
                    src={optimizeCloudinaryUrl(current.imageUrl, 1400)}
                    alt={currentTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain bg-[#0A0A0A]"
                  />
                </AnimatePresence>

                {/* Mobile & hover pointing finger pill floating on the right edge */}
                {hasMultiple && (
                  <span className="lg:hidden absolute right-3 bottom-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0A0A0A]/85 border border-[#8EB69B]/60 backdrop-blur-sm shadow-lg">
                    <NextPhotoFingerCue label={t.nextHint} />
                  </span>
                )}
              </button>
            </ViewfinderFrame>
          </div>
        </div>

        {/* Next-photo peeking preview with animated pointing finger cue (desktop) */}
        {hasMultiple && (
          <div className="lg:col-span-4 flex flex-col justify-between gap-5 h-full">
            <motion.button
              type="button"
              onClick={goNext}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              aria-label={`${t.nextHint} — ${nextTitle}`}
              className="group relative w-full text-left rounded-sm border border-[#235347] hover:border-[#8EB69B] bg-[#0A0A0A] overflow-hidden cursor-pointer transition-colors"
            >
              <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] w-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`next-${nextPhoto.id}`}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 0.45, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.42, ease: SHUTTER_EASE }}
                    src={optimizeCloudinaryUrl(nextPhoto.imageUrl, 600)}
                    alt={nextTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-opacity duration-300 group-hover:opacity-65"
                  />
                </AnimatePresence>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/45 to-[#0A0A0A]/25"
                />

                {/* Central animated pointing-finger cue inviting click */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-3">
                  <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-full border border-[#8EB69B]/75 bg-[#051F20]/85 backdrop-blur-sm group-hover:bg-[#235347]/90 group-hover:border-[#DAF1DE] transition-colors">
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
                      transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-full border border-[#8EB69B]"
                    />
                    <NextPhotoFingerCue compact />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#8EB69B]">
                      {t.upNext} · {String(nextIndex + 1).padStart(2, '0')}
                    </p>
                    <p className="font-display text-2xl font-medium text-[#DAF1DE] leading-tight">
                      {nextTitle}
                    </p>
                    <p className="text-xs text-[#DAF1DE]/75">{t.clickToAdvance}</p>
                  </div>
                </div>
              </div>
            </motion.button>

            <button
              type="button"
              onClick={goNext}
              className="w-full min-h-[46px] px-5 py-3 rounded bg-[#235347] hover:bg-[#8EB69B] text-[#DAF1DE] hover:text-[#0A0A0A] transition-colors inline-flex items-center justify-between text-sm font-medium cursor-pointer group"
            >
              <span>{t.nextHint}</span>
              <NextPhotoFingerCue compact className="text-current" />
            </button>
          </div>
        )}
      </div>

      {/* Caption & progress bar */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={`caption-${current.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.28, ease: SHUTTER_EASE }}
              className="space-y-1"
            >
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#DAF1DE]">
                {currentTitle}
              </h2>
              {currentDesc && (
                <p className="text-sm text-[#8EB69B] max-w-2xl leading-relaxed">{currentDesc}</p>
              )}
            </motion.div>
          </AnimatePresence>
          <span className="text-xs text-[#8EB69B] shrink-0">
            {CATEGORY_LABELS[current.category][lang]}
          </span>
        </div>

        {/* Hairline film advance progress bar */}
        <div className="h-[2px] w-full bg-[#163832] overflow-hidden rounded-full">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45, ease: SHUTTER_EASE }}
            className="h-full bg-gradient-to-r from-[#235347] via-[#8EB69B] to-[#DAF1DE]"
          />
        </div>
      </div>
    </div>
  );
}
