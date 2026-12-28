import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SHUTTER_EASE, ShutterReveal } from '../components/PhotoMotion';
import { UI_TEXT } from '../lib/i18n';
import { isSafeHttpsUrl, optimizeCloudinaryUrl } from '../lib/validation';
import type { ArticleItem, Language } from '../types';

interface Props {
  lang: Language;
  articles: ArticleItem[];
  activeSlug: string | null;
  onSelectArticle: (slug: string | null) => void;
}

function formatDate(article: ArticleItem, lang: Language): string {
  const ts = article.publishedAt || article.createdAt;
  if (!ts || typeof ts.toDate !== 'function') return '';
  return ts.toDate().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function BlogPage({ lang, articles, activeSlug, onSelectArticle }: Props) {
  const t = UI_TEXT[lang];
  const selected = activeSlug ? articles.find((a) => a.slug === activeSlug) : null;

  if (selected) {
    const title = lang === 'fr' ? selected.titleFr : selected.titleEn;
    const excerpt = lang === 'fr' ? selected.excerptFr : selected.excerptEn;
    const content = lang === 'fr' ? selected.contentFr : selected.contentEn;
    const paragraphs = content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const dateLabel = formatDate(selected, lang);

    return (
      <article className="max-w-3xl mx-auto px-5 md:px-10 py-14 md:py-20 space-y-10">
        <button
          type="button"
          onClick={() => onSelectArticle(null)}
          className="inline-flex items-center gap-2 text-sm text-[#8EB69B] hover:text-[#DAF1DE] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t.sections.backToBlog}
        </button>

        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: SHUTTER_EASE }}
          className="space-y-4 border-b border-[#163832] pb-8"
        >
          {dateLabel && <p className="text-xs text-[#8EB69B] tabular-nums">{dateLabel}</p>}
          <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-[#DAF1DE] leading-[1.02]">
            {title}
          </h1>
          <p className="text-lg text-[#DAF1DE]/80 leading-relaxed">{excerpt}</p>
        </motion.header>

        {selected.coverUrl && isSafeHttpsUrl(selected.coverUrl) && (
          <ShutterReveal immediate delay={0.08}>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-md border border-[#163832] bg-[#051F20]">
              <img
                src={optimizeCloudinaryUrl(selected.coverUrl, 1400)}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </ShutterReveal>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.16, ease: SHUTTER_EASE }}
          className="space-y-6 text-base leading-[1.8] text-[#DAF1DE]/90"
        >
          {paragraphs.map((paragraph, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </motion.div>
      </article>
    );
  }

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 space-y-3"
      >
        <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
          {t.sections.blogTitle}
        </h1>
        <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
          {t.sections.blogSubtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {articles.map((article, idx) => {
          const title = lang === 'fr' ? article.titleFr : article.titleEn;
          const excerpt = lang === 'fr' ? article.excerptFr : article.excerptEn;
          const dateLabel = formatDate(article, lang);
          return (
            <motion.button
              key={article.id}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.42, delay: idx * 0.055, ease: SHUTTER_EASE }}
              onClick={() => onSelectArticle(article.slug)}
              className="group text-left p-6 rounded-md bg-[#051F20] border border-[#163832] hover:border-[#235347] transition-colors flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                {article.coverUrl && isSafeHttpsUrl(article.coverUrl) && (
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#0B2B26]">
                    <img
                      src={optimizeCloudinaryUrl(article.coverUrl, 800)}
                      alt={title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  {dateLabel && <p className="text-xs text-[#8EB69B] tabular-nums">{dateLabel}</p>}
                  <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] group-hover:text-[#8EB69B] transition-colors">
                    {title}
                  </h2>
                  <p className="text-sm text-[#DAF1DE]/75 leading-relaxed line-clamp-3">
                    {excerpt}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8EB69B] group-hover:text-[#DAF1DE]">
                {t.sections.readArticle}
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
