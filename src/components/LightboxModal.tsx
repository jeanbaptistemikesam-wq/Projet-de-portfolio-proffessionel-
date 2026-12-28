import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import { optimizeCloudinaryUrl } from '../lib/validation';
import type { Language, PhotoItem } from '../types';
import { NextPhotoFingerCue, SHUTTER_EASE } from './PhotoMotion';

interface Props {
  photos: PhotoItem[];
  index: number;
  lang: Language;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

const lightboxSlideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 58 : -58,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -58 : 58,
    opacity: 0,
    scale: 0.985,
  }),
};

export function LightboxModal({ photos, index, lang, onClose, onChangeIndex }: Props) {
  const photo = photos[index];
  const t = UI_TEXT[lang].lightbox;
  const [direction, setDirection] = useState(1);

  const goNext = () => {
    if (photos.length <= 1) return;
    setDirection(1);
    onChangeIndex((index + 1) % photos.length);
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    setDirection(-1);
    onChangeIndex((index - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setDirection(1);
        onChangeIndex((index + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setDirection(-1);
        onChangeIndex((index - 1 + photos.length) % photos.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [index, onChangeIndex, onClose, photos.length]);

  if (!photo) return null;

  const title = lang === 'fr' ? photo.titleFr : photo.titleEn;
  const description = lang === 'fr' ? photo.descriptionFr : photo.descriptionEn;
  const location = lang === 'fr' ? photo.locationFr : photo.locationEn;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: SHUTTER_EASE }}
      className="fixed inset-0 z-50 bg-[#0A0A0A]/96 backdrop-blur-sm flex flex-col justify-between p-4 md:p-8"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 max-w-[1400px] w-full mx-auto">
        <div className="text-xs text-[#8EB69B] flex items-center gap-2">
          <span className="tabular-nums">
            {String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{CATEGORY_LABELS[photo.category][lang]}</span>
          {location && (
            <>
              <span aria-hidden="true">·</span>
              <span>{location}</span>
            </>
          )}
          {photo.year && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{photo.year}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] hover:bg-[#163832] rounded transition-colors cursor-pointer"
          aria-label={t.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="flex-1 min-h-0 flex items-center justify-center gap-4 my-4 max-w-[1400px] w-full mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            className="hidden sm:inline-flex min-h-[48px] min-w-[48px] items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#0B2B26] rounded transition-colors shrink-0 cursor-pointer"
            aria-label={t.prev}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="relative max-h-[70vh] w-full flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.img
              key={photo.id}
              custom={direction}
              variants={lightboxSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4, ease: SHUTTER_EASE }}
              src={optimizeCloudinaryUrl(photo.imageUrl, 1800)}
              alt={title}
              referrerPolicy="no-referrer"
              onClick={photos.length > 1 ? goNext : undefined}
              className={`max-h-[70vh] max-w-full object-contain rounded-sm ${
                photos.length > 1 ? 'cursor-pointer' : ''
              }`}
            />
          </AnimatePresence>
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            className="hidden sm:inline-flex min-h-[48px] px-4 items-center justify-center gap-2 border border-[#235347] bg-[#051F20] text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#235347] rounded transition-colors shrink-0 cursor-pointer"
            aria-label={t.next}
          >
            <NextPhotoFingerCue compact />
          </button>
        )}
      </div>

      <div
        className="max-w-3xl w-full mx-auto text-center space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile pointing-finger controls */}
        {photos.length > 1 && (
          <div className="flex sm:hidden items-center justify-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label={t.prev}
              className="min-h-[44px] px-4 inline-flex items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] rounded"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={t.next}
              className="min-h-[44px] px-5 inline-flex items-center gap-2 border border-[#235347] bg-[#051F20] text-[#DAF1DE] rounded"
            >
              <NextPhotoFingerCue label={t.next} />
            </button>
          </div>
        )}

        <motion.div
          key={`meta-${photo.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: SHUTTER_EASE }}
          className="space-y-1.5"
        >
          <h3 className="font-display text-2xl font-semibold tracking-tight text-[#DAF1DE]">
            {title}
          </h3>
          {description && <p className="text-sm text-[#DAF1DE]/80 leading-relaxed">{description}</p>}
          {photo.cameraMeta && (
            <p className="text-xs text-[#8EB69B] tabular-nums">{photo.cameraMeta}</p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
