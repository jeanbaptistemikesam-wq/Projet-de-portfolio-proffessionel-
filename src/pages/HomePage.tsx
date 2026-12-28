import { motion } from 'framer-motion';
import { ArrowRight, Camera, Download } from 'lucide-react';
import {
  ApertureIrisMark,
  SHUTTER_EASE,
  ShutterReveal,
  ViewfinderFrame,
} from '../components/PhotoMotion';
import { ServiceIcon } from '../components/ServiceIcon';
import { StarRatingDisplay } from '../components/EmojiCommentBox';
import { PromoPuzzleSection } from '../components/PromoPuzzleSection';
import { IDENTITY, PHOTO_CATEGORIES } from '../lib/constants';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import { isSafeAssetUrl, isSafeHttpsUrl, optimizeCloudinaryUrl } from '../lib/validation';
import type {
  AppSettings,
  ArticleItem,
  ClientReviewItem,
  Language,
  PageRoute,
  PhotoCategory,
  PhotoItem,
  ServiceItem,
  SiteProfile,
  TestimonialItem,
} from '../types';

interface Props {
  lang: Language;
  profile: SiteProfile | null;
  services: ServiceItem[];
  photos: PhotoItem[];
  testimonials: TestimonialItem[];
  clientReviews: ClientReviewItem[];
  articles: ArticleItem[];
  settings: AppSettings;
  onUsePromoCode: (code: string, discountPercent: number) => void;
  onNavigate: (route: PageRoute, opts?: { service?: string; category?: PhotoCategory | 'all'; articleSlug?: string }) => void;
  onOpenLightbox: (list: PhotoItem[], index: number) => void;
}

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } },
};

export function HomePage({
  lang,
  profile,
  services,
  photos,
  testimonials,
  clientReviews,
  articles,
  settings,
  onUsePromoCode,
  onNavigate,
  onOpenLightbox,
}: Props) {
  const t = UI_TEXT[lang];
  const hasPortrait = Boolean(profile?.portraitUrl && isSafeAssetUrl(profile.portraitUrl));
  const hasCv = Boolean(profile?.cvUrl && isSafeHttpsUrl(profile.cvUrl));
  const bio =
    (lang === 'fr' ? profile?.bioFr : profile?.bioEn)?.trim() ||
    (lang === 'fr' ? IDENTITY.bioFr : IDENTITY.bioEn);

  const featuredPhotos =
    photos.filter((p) => p.featured).length > 0
      ? photos.filter((p) => p.featured).slice(0, 6)
      : photos.slice(0, 6);

  return (
    <div className="space-y-24 md:space-y-32">
      {/* Split-Screen Editorial Hero: Name + Bio Left, Large Portrait Right */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-10 md:pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between gap-10 py-2"
          >
            <div className="space-y-6">
              <p className="text-xs tracking-[0.14em] text-[#8EB69B]">
                {lang === 'fr' ? IDENTITY.locationFr : IDENTITY.locationEn} · {t.nav.portfolio}
              </p>

              <h1 className="font-display text-[clamp(3.25rem,7vw,6.25rem)] font-bold leading-[0.94] tracking-[-0.02em] text-[#DAF1DE]">
                {IDENTITY.fullName}
              </h1>

              <p className="text-base md:text-lg leading-relaxed text-[#DAF1DE]/80 max-w-xl">
                {t.hero.lead}
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="min-h-[44px] px-6 py-3 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  {t.hero.ctaPrimary}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="min-h-[44px] px-6 py-3 text-sm font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded transition-colors cursor-pointer"
                >
                  {t.hero.ctaSecondary}
                </button>
                {hasCv && profile?.cvUrl && (
                  <a
                    href={profile.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-3 text-sm font-medium text-[#8EB69B] hover:text-[#DAF1DE] inline-flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    {t.sections.downloadCv}
                  </a>
                )}
              </div>

              <div className="pt-6 border-t border-[#163832] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8EB69B]">
                <span>{IDENTITY.email}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{IDENTITY.phoneDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>{IDENTITY.instagramHandle}</span>
              </div>
            </div>
          </motion.div>

          {/* Right column: Official portrait with darkroom shutter curtain reveal & viewfinder lock */}
          <div className="lg:col-span-6">
            <ViewfinderFrame
              className="aspect-[2/3] w-full max-w-[460px] mx-auto lg:ml-auto lg:mr-0 rounded-md overflow-hidden border border-[#163832] bg-[#0A0A0A]"
              accentClass="border-[#DAF1DE]/65"
            >
              {hasPortrait && profile?.portraitUrl ? (
                <ShutterReveal immediate delay={0.1} className="w-full h-full">
                  <img
                    src={optimizeCloudinaryUrl(profile.portraitUrl, 1200)}
                    alt={`${IDENTITY.fullName} — ${lang === 'fr' ? 'Portrait officiel' : 'Official portrait'}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover/vf:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0A0A0A]/45 via-transparent to-transparent"
                  />
                </ShutterReveal>
              ) : (
                <div className="w-full h-full slot-grid-bg flex flex-col items-center justify-center p-8 text-center relative">
                  {/* Minimal viewfinder corner marks */}
                  <span aria-hidden="true" className="absolute top-6 left-6 w-5 h-5 border-t border-l border-[#235347]" />
                  <span aria-hidden="true" className="absolute top-6 right-6 w-5 h-5 border-t border-r border-[#235347]" />
                  <span aria-hidden="true" className="absolute bottom-6 left-6 w-5 h-5 border-b border-l border-[#235347]" />
                  <span aria-hidden="true" className="absolute bottom-6 right-6 w-5 h-5 border-b border-r border-[#235347]" />

                  <div className="w-14 h-14 rounded-full border border-[#235347] bg-[#0B2B26] flex items-center justify-center mb-5">
                    <Camera className="w-6 h-6 text-[#8EB69B]" strokeWidth={1.4} aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl font-semibold tracking-wide text-[#DAF1DE]">
                    {t.hero.portraitSlotTitle}
                  </p>
                  <p className="mt-2 text-sm text-[#8EB69B] max-w-xs leading-relaxed">
                    {t.hero.portraitSlotDesc}
                  </p>
                </div>
              )}
            </ViewfinderFrame>
          </div>
        </div>
      </section>

      {/* Disciplines & Portfolio Preview */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="max-w-[1280px] mx-auto px-5 md:px-10 space-y-10"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#163832] pb-6">
          <div className="space-y-2">
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-[#DAF1DE]">
              {t.sections.portfolioTitle}
            </h2>
            <p className="text-sm md:text-base text-[#8EB69B] max-w-2xl">
              {t.sections.portfolioSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('portfolio')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#DAF1DE] hover:text-[#8EB69B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.sections.viewAllPortfolio}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {featuredPhotos.length > 0 ? (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${
              featuredPhotos.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            }`}
          >
            {featuredPhotos.map((photo, idx) => {
              const title = lang === 'fr' ? photo.titleFr : photo.titleEn;
              return (
                <ShutterReveal key={photo.id} delay={idx * 0.06}>
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(featuredPhotos, idx)}
                    className="group w-full text-left focus-visible:outline-[#8EB69B] cursor-pointer space-y-3"
                  >
                    <ViewfinderFrame
                      className="aspect-[3/4] w-full overflow-hidden rounded-sm border border-[#163832] bg-[#051F20]"
                      accentClass="border-[#DAF1DE]/70 opacity-0 group-hover/vf:opacity-100 transition-opacity duration-300"
                    >
                      <img
                        src={optimizeCloudinaryUrl(photo.imageUrl, 900)}
                        alt={title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </ViewfinderFrame>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-xl font-medium text-[#DAF1DE] group-hover:text-[#8EB69B] transition-colors truncate">
                        {title}
                      </h3>
                      <span className="text-xs text-[#8EB69B] shrink-0 tabular-nums">
                        {CATEGORY_LABELS[photo.category][lang]}
                      </span>
                    </div>
                  </button>
                </ShutterReveal>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PHOTO_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onNavigate('portfolio', { category })}
                className="group aspect-[4/5] w-full rounded-sm border border-[#163832] hover:border-[#235347] slot-grid-bg p-6 flex flex-col justify-between text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-[#8EB69B]">
                  <span>{CATEGORY_LABELS[category][lang]}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="font-display text-2xl font-medium text-[#DAF1DE]">
                    {CATEGORY_LABELS[category][lang]}
                  </p>
                  <p className="text-xs text-[#8EB69B] leading-relaxed">
                    {lang === 'fr'
                      ? 'Emplacement vide — prêt pour vos photos Cloudinary'
                      : 'Empty slot — ready for Cloudinary uploads'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </motion.section>

      {/* Interactive Promo Puzzle Game */}
      <PromoPuzzleSection
        lang={lang}
        photos={photos}
        settings={settings}
        onUsePromoCode={onUsePromoCode}
      />

      {/* Services Cards */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="max-w-[1280px] mx-auto px-5 md:px-10 space-y-10"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#163832] pb-6">
          <div className="space-y-2">
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-[#DAF1DE]">
              {t.sections.servicesTitle}
            </h2>
            <p className="text-sm md:text-base text-[#8EB69B] max-w-2xl">
              {t.sections.servicesSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#DAF1DE] hover:text-[#8EB69B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.sections.viewAllServices}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, idx) => {
            const title = lang === 'fr' ? service.titleFr : service.titleEn;
            const description = lang === 'fr' ? service.descriptionFr : service.descriptionEn;
            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.42, delay: idx * 0.05, ease: SHUTTER_EASE }}
                className="group relative overflow-hidden flex flex-col justify-between gap-6 p-7 rounded-md bg-[#051F20] border border-[#163832] hover:border-[#235347] transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#8EB69B] scale-x-0 origin-left transition-transform duration-300 ease-out group-hover:scale-x-100"
                />
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B] transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-105">
                    <ServiceIcon name={service.icon} />
                  </div>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#DAF1DE]">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#DAF1DE]/80">{description}</p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact', { service: title })}
                    className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-[#8EB69B] hover:text-[#DAF1DE] transition-colors cursor-pointer"
                  >
                    {t.serviceCta}
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </motion.section>

      {/* Biography Band */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="border-y border-[#163832] bg-[#051F20]/70"
      >
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <ApertureIrisMark className="w-11 h-11" />
            <div className="space-y-1.5">
              <h2 className="font-display text-4xl font-semibold tracking-tight text-[#DAF1DE]">
                {t.sections.aboutTitle}
              </h2>
              <p className="text-sm text-[#8EB69B]">{t.sections.aboutLead}</p>
            </div>
          </div>
          <div className="lg:col-span-8 space-y-6">
            <p className="text-lg md:text-xl leading-relaxed text-[#DAF1DE]/95 max-w-3xl">
              « {bio} »
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#8EB69B] hover:text-[#DAF1DE] transition-colors cursor-pointer"
              >
                {lang === 'fr' ? 'En savoir plus' : 'Read full profile'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('experience')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#8EB69B] hover:text-[#DAF1DE] transition-colors cursor-pointer"
              >
                {lang === 'fr' ? 'Voir le parcours' : 'View journey'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Conditional Testimonials Preview (ONLY rendered when non-empty) */}
      {(testimonials.length > 0 || clientReviews.length > 0) && (
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="max-w-[1280px] mx-auto px-5 md:px-10 space-y-10"
        >
          <div className="flex items-end justify-between border-b border-[#163832] pb-6">
            <h2 className="font-display text-4xl font-semibold tracking-tight text-[#DAF1DE]">
              {t.sections.testimonialsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('testimonials')}
              className="text-sm text-[#8EB69B] hover:text-[#DAF1DE] inline-flex items-center gap-2 cursor-pointer"
            >
              {lang === 'fr' ? 'Tout voir & laisser un avis' : 'View all & review'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clientReviews.slice(0, 3).map((item) => (
              <blockquote
                key={item.id}
                className="p-7 rounded-md bg-[#051F20] border border-[#163832] flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <StarRatingDisplay value={item.rating} size="sm" />
                  <p className="text-sm leading-relaxed text-[#DAF1DE]/90 whitespace-pre-wrap break-words">
                    {item.comment}
                  </p>
                </div>
                <footer className="space-y-0.5 text-xs">
                  <p className="font-medium text-[#DAF1DE]">{item.authorName}</p>
                  {item.projectRef && <p className="text-[#8EB69B]">{item.projectRef}</p>}
                </footer>
              </blockquote>
            ))}
            {testimonials.slice(0, Math.max(0, 3 - clientReviews.length)).map((item) => (
              <blockquote
                key={item.id}
                className="p-7 rounded-md bg-[#051F20] border border-[#163832] flex flex-col justify-between gap-6"
              >
                <p className="text-sm leading-relaxed text-[#DAF1DE]/90">
                  « {lang === 'fr' ? item.quoteFr : item.quoteEn} »
                </p>
                <footer className="space-y-0.5 text-xs">
                  <p className="font-medium text-[#DAF1DE]">{item.authorName}</p>
                  <p className="text-[#8EB69B]">
                    {[lang === 'fr' ? item.roleFr : item.roleEn, item.projectRef]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </motion.section>
      )}

      {/* Conditional Blog Preview (ONLY rendered when published articles exist) */}
      {articles.length > 0 && (
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="max-w-[1280px] mx-auto px-5 md:px-10 space-y-10"
        >
          <div className="flex items-end justify-between border-b border-[#163832] pb-6">
            <h2 className="font-display text-4xl font-semibold tracking-tight text-[#DAF1DE]">
              {t.sections.blogTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('blog')}
              className="text-sm text-[#8EB69B] hover:text-[#DAF1DE] inline-flex items-center gap-2 cursor-pointer"
            >
              {lang === 'fr' ? 'Tous les articles' : 'All articles'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.slice(0, 3).map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onNavigate('blog', { articleSlug: article.slug })}
                className="group text-left p-6 rounded-md bg-[#051F20] border border-[#163832] hover:border-[#235347] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  {article.coverUrl && isSafeHttpsUrl(article.coverUrl) && (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#0B2B26]">
                      <img
                        src={optimizeCloudinaryUrl(article.coverUrl, 800)}
                        alt={lang === 'fr' ? article.titleFr : article.titleEn}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  )}
                  <h3 className="font-display text-2xl font-semibold text-[#DAF1DE] group-hover:text-[#8EB69B] transition-colors">
                    {lang === 'fr' ? article.titleFr : article.titleEn}
                  </h3>
                  <p className="text-sm text-[#8EB69B] line-clamp-3">
                    {lang === 'fr' ? article.excerptFr : article.excerptEn}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DAF1DE]">
                  {t.sections.readArticle}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}
