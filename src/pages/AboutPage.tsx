import { motion } from 'framer-motion';
import { ArrowRight, Camera, Download } from 'lucide-react';
import {
  ApertureIrisMark,
  OpticalParallax,
  SHUTTER_EASE,
  ShutterReveal,
  ViewfinderFrame,
} from '../components/PhotoMotion';
import { IDENTITY, PHOTO_CATEGORIES } from '../lib/constants';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import { isSafeAssetUrl, isSafeHttpsUrl, optimizeCloudinaryUrl } from '../lib/validation';
import type { Language, PageRoute, SiteProfile } from '../types';

interface Props {
  lang: Language;
  profile: SiteProfile | null;
  onNavigate: (route: PageRoute) => void;
}

export function AboutPage({ lang, profile, onNavigate }: Props) {
  const t = UI_TEXT[lang];
  const hasPortrait = Boolean(profile?.portraitUrl && isSafeAssetUrl(profile.portraitUrl));
  const hasCv = Boolean(profile?.cvUrl && isSafeHttpsUrl(profile.cvUrl));
  const bio =
    (lang === 'fr' ? profile?.bioFr : profile?.bioEn)?.trim() ||
    (lang === 'fr' ? IDENTITY.bioFr : IDENTITY.bioEn);
  const availability = (lang === 'fr' ? profile?.availabilityFr : profile?.availabilityEn)?.trim();

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-16">
      <div className="border-b border-[#163832] pb-8 flex items-end justify-between gap-4">
        <div className="space-y-3">
          <p className="text-xs tracking-[0.14em] text-[#8EB69B]">
            {lang === 'fr' ? IDENTITY.locationFr : IDENTITY.locationEn}
          </p>
          <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
            {t.sections.aboutTitle}
          </h1>
        </div>
        <ApertureIrisMark className="w-12 h-12 hidden sm:inline-flex" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5">
          <ViewfinderFrame
            className="aspect-[2/3] w-full rounded-md overflow-hidden border border-[#163832] bg-[#0A0A0A]"
            accentClass="border-[#DAF1DE]/65"
          >
            {hasPortrait && profile?.portraitUrl ? (
              <ShutterReveal immediate delay={0.08} className="w-full h-full">
                <OpticalParallax offset={12} className="w-full h-full">
                  <img
                    src={optimizeCloudinaryUrl(profile.portraitUrl, 1000)}
                    alt={IDENTITY.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </OpticalParallax>
              </ShutterReveal>
            ) : (
              <div className="w-full h-full slot-grid-bg flex flex-col items-center justify-center p-8 text-center">
                <Camera className="w-8 h-8 text-[#8EB69B] mb-4" strokeWidth={1.4} aria-hidden="true" />
                <p className="font-display text-2xl font-medium text-[#DAF1DE]">
                  {t.hero.portraitSlotTitle}
                </p>
                <p className="mt-2 text-xs text-[#8EB69B] max-w-xs leading-relaxed">
                  {t.hero.portraitSlotDesc}
                </p>
              </div>
            )}
          </ViewfinderFrame>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: SHUTTER_EASE }}
          className="lg:col-span-7 space-y-8"
        >
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#DAF1DE]">
            {t.sections.aboutLead}
          </h2>

          <p className="text-lg leading-relaxed text-[#DAF1DE]/90 max-w-2xl">
            « {bio} »
          </p>

          {availability && (
            <div className="border-t border-[#163832] pt-6">
              <p className="text-xs text-[#8EB69B] mb-1">
                {lang === 'fr' ? 'Disponibilités' : 'Availability'}
              </p>
              <p className="text-sm text-[#DAF1DE]">{availability}</p>
            </div>
          )}

          <div className="border-t border-[#163832] pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs text-[#8EB69B] mb-1">
                {lang === 'fr' ? 'Spécialités photographiques' : 'Photography disciplines'}
              </p>
              <p className="text-[#DAF1DE]">
                {PHOTO_CATEGORIES.map((c) => CATEGORY_LABELS[c][lang]).join(' · ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8EB69B] mb-1">
                {lang === 'fr' ? 'Base d’opération' : 'Based in'}
              </p>
              <p className="text-[#DAF1DE]">
                {lang === 'fr' ? IDENTITY.locationFr : IDENTITY.locationEn}
              </p>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="min-h-[44px] px-6 py-3 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {t.hero.ctaPrimary}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {hasCv && profile?.cvUrl && (
              <a
                href={profile.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-3 text-sm font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded transition-colors inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {t.sections.downloadCv}
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
