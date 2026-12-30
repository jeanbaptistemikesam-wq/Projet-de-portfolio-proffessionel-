import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Music } from 'lucide-react';
import { useState } from 'react';
import { SHUTTER_EASE, ViewfinderFrame } from '../components/PhotoMotion';
import { PortfolioAudioBar } from '../components/PortfolioAudioBar';
import { PortfolioSpotlightDeck } from '../components/PortfolioSpotlightDeck';
import { PHOTO_CATEGORIES } from '../lib/constants';
import { getCategoryLabel, UI_TEXT } from '../lib/i18n';
import { optimizeCloudinaryUrl } from '../lib/validation';
import type { CustomCategory, Language, PhotoCategory, PhotoItem } from '../types';

interface Props {
  lang: Language;
  photos: PhotoItem[];
  customCategories?: CustomCategory[];
  activeCategory: PhotoCategory | 'all';
  onChangeCategory: (category: PhotoCategory | 'all') => void;
  onOpenLightbox: (list: PhotoItem[], index: number) => void;
}

export function PortfolioPage({
  lang,
  photos,
  customCategories = [],
  activeCategory,
  onChangeCategory,
  onOpenLightbox,
}: Props) {
  const t = UI_TEXT[lang];
  const [audioOpen, setAudioOpen] = useState(false);
  const filtered =
    activeCategory === 'all' ? photos : photos.filter((p) => p.category === activeCategory);

  const allCategories: PhotoCategory[] = [
    ...PHOTO_CATEGORIES,
    ...customCategories
      .map((c) => c.id)
      .filter((id) => !PHOTO_CATEGORIES.includes(id)),
  ];
  const filterOptions: (PhotoCategory | 'all')[] = ['all', ...allCategories];

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-14 md:pt-20 pb-28 space-y-12">
      <div className="border-b border-[#163832] pb-8 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: SHUTTER_EASE }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-3">
            <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
              {t.sections.portfolioTitle}
            </h1>
            <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
              {t.sections.portfolioSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAudioOpen((prev) => !prev)}
            aria-expanded={audioOpen}
            className={`self-start sm:self-end min-h-[42px] px-4 py-2 rounded-full border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              audioOpen
                ? 'bg-[#235347] border-[#8EB69B] text-[#DAF1DE]'
                : 'bg-[#051F20] border-[#235347] text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#0B2B26]'
            }`}
          >
            <Music className="w-4 h-4 text-[#8EB69B]" aria-hidden="true" />
            <span>{t.audioBar.toggle}</span>
          </button>
        </motion.div>

        {/* Interactive Category Filter Tabs with smooth sliding shutter pill */}
        <div
          role="tablist"
          aria-label={lang === 'fr' ? 'Filtrer par catégorie' : 'Filter by category'}
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-[#051F20] border border-[#163832]"
        >
          {filterOptions.map((cat) => {
            const active = activeCategory === cat;
            const count =
              cat === 'all' ? photos.length : photos.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onChangeCategory(cat)}
                className={`relative min-h-[40px] px-4 py-2 text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#DAF1DE]' : 'text-[#8EB69B] hover:text-[#DAF1DE]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portfolioFilterIndicator"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#235347] rounded"
                  />
                )}
                <span className="relative z-10">
                  {getCategoryLabel(cat, lang, customCategories)}
                  {count > 0 && (
                    <span className="ml-1.5 text-xs opacity-75 tabular-nums">{count}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence>
          {activeCategory === 'professional' && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: SHUTTER_EASE }}
              className="text-sm text-[#DAF1DE]/85 max-w-2xl leading-relaxed"
            >
              {t.sections.professionalNote}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-12">
          <PortfolioSpotlightDeck
            lang={lang}
            photos={filtered}
            resetKey={activeCategory}
            onExpand={(idx) => onOpenLightbox(filtered, idx)}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: SHUTTER_EASE }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
            >
            {filtered.map((photo, index) => {
              const title = lang === 'fr' ? photo.titleFr : photo.titleEn;
              const location = lang === 'fr' ? photo.locationFr : photo.locationEn;
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  initial={{ clipPath: 'inset(0% 0% 8% 0%)', opacity: 0, scale: 1.02 }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45, delay: index * 0.05, ease: SHUTTER_EASE }}
                  onClick={() => onOpenLightbox(filtered, index)}
                  className="group text-left space-y-3 cursor-pointer"
                >
                  <ViewfinderFrame
                    className="aspect-[4/5] w-full overflow-hidden rounded-sm border border-[#163832] bg-[#051F20]"
                    accentClass="border-[#DAF1DE]/75 opacity-0 group-hover/vf:opacity-100 transition-opacity duration-300"
                  >
                    <img
                      src={optimizeCloudinaryUrl(photo.imageUrl, 900)}
                      alt={title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </ViewfinderFrame>
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-2xl font-medium text-[#DAF1DE] group-hover:text-[#8EB69B] transition-colors truncate">
                        {title}
                      </h2>
                      <span className="text-xs text-[#8EB69B] tabular-nums shrink-0">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-xs text-[#8EB69B] flex items-center gap-2">
                      <span>{getCategoryLabel(photo.category, lang, customCategories)}</span>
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
                    </p>
                  </div>
                </motion.button>
              );
            })}
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        <motion.div
          key={`empty-${activeCategory}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SHUTTER_EASE }}
          className="space-y-8"
        >
          <div className="rounded-md border border-[#163832] slot-grid-bg px-8 py-14 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full border border-[#235347] bg-[#0B2B26] flex items-center justify-center">
              <Camera className="w-5 h-5 text-[#8EB69B]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
              {t.sections.emptyGalleryTitle}
            </h2>
            <p className="text-sm text-[#8EB69B] max-w-lg mx-auto leading-relaxed">
              {activeCategory === 'all'
                ? t.sections.emptyGalleryDesc
                : t.sections.emptyCategoryDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(activeCategory === 'all' ? allCategories : [activeCategory]).map((category) => (
              <div
                key={category}
                className="aspect-[4/5] rounded-sm border border-dashed border-[#235347] bg-[#051F20]/50 p-6 flex flex-col justify-between"
              >
                <span className="text-xs text-[#8EB69B]">{getCategoryLabel(category, lang, customCategories)}</span>
                <p className="text-xs text-[#8EB69B]/80">
                  {lang === 'fr' ? 'Emplacement vide' : 'Empty slot'}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <PortfolioAudioBar lang={lang} isOpen={audioOpen} onToggleOpen={setAudioOpen} />
    </section>
  );
}
