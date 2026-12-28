import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Minus, Music, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_TEXT } from '../lib/i18n';
import type { Language } from '../types';
import { SHUTTER_EASE } from './PhotoMotion';

const COLDPLAY_SPOTIFY_EMBED_URL =
  'https://open.spotify.com/embed/artist/4gzpq5DPGxSnKTe4SA8HAU?utm_source=generator&theme=0';
const COLDPLAY_SPOTIFY_ARTIST_URL =
  'https://open.spotify.com/artist/4gzpq5DPGxSnKTe4SA8HAU';

interface Props {
  lang: Language;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
}

function EqualizerBars({ active }: { active: boolean }) {
  const heights = [0.55, 1, 0.72];
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2.5px] h-3.5 w-3.5">
      {heights.map((h, i) => (
        <motion.span
          key={i}
          style={{ transformOrigin: '50% 100%' }}
          animate={active ? { scaleY: [0.35, h, 0.45, 0.9, 0.35] } : { scaleY: 0.4 }}
          transition={
            active
              ? { duration: 1.05 + i * 0.18, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
          className="w-[2.5px] h-full rounded-full bg-[#8EB69B]"
        />
      ))}
    </span>
  );
}

export function PortfolioAudioBar({ lang, isOpen, onToggleOpen }: Props) {
  const t = UI_TEXT[lang].audioBar;
  const [scrolledIntoGallery, setScrolledIntoGallery] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 140) {
        setScrolledIntoGallery(true);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showFloatingDock = (scrolledIntoGallery && !dismissed) || isOpen;

  return (
    <AnimatePresence>
      {showFloatingDock && (
        <motion.aside
          key="portfolio-audio-dock"
          aria-label={`${t.title} — ${t.subtitle}`}
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ duration: 0.35, ease: SHUTTER_EASE }}
          className="fixed bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)]"
        >
          {isOpen ? (
            <div className="w-[320px] sm:w-[356px] rounded-lg border border-[#235347] bg-[#051F20]/96 backdrop-blur-md shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#163832]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <EqualizerBars active />
                  <div className="min-w-0">
                    <p className="font-display text-lg leading-none font-semibold text-[#DAF1DE] truncate">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-[#8EB69B] truncate mt-0.5">{t.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={COLDPLAY_SPOTIFY_ARTIST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.openExternal}
                    title={t.openExternal}
                    className="w-8 h-8 inline-flex items-center justify-center rounded text-[#8EB69B] hover:text-[#DAF1DE] hover:bg-[#0B2B26] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleOpen(false)}
                    aria-label={t.minimize}
                    className="w-8 h-8 inline-flex items-center justify-center rounded text-[#8EB69B] hover:text-[#DAF1DE] hover:bg-[#0B2B26] transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-[#0A0A0A] p-2">
                <iframe
                  title="Coldplay — Spotify Player"
                  src={COLDPLAY_SPOTIFY_EMBED_URL}
                  width="100%"
                  height="152"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  className="rounded-md border-0 block"
                />
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center rounded-full border border-[#235347] bg-[#051F20]/92 backdrop-blur-md shadow-xl overflow-hidden">
              <button
                type="button"
                onClick={() => onToggleOpen(true)}
                className="min-h-[44px] pl-4 pr-3 inline-flex items-center gap-2.5 text-sm font-medium text-[#DAF1DE] hover:bg-[#0B2B26] transition-colors cursor-pointer"
              >
                <Music className="w-4 h-4 text-[#8EB69B]" aria-hidden="true" />
                <span>{t.toggle}</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label={t.close}
                className="min-h-[44px] px-3 border-l border-[#163832] text-[#8EB69B] hover:text-[#DAF1DE] hover:bg-[#0B2B26] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
