import { motion } from 'framer-motion';
import { SHUTTER_EASE } from '../components/PhotoMotion';
import { UI_TEXT } from '../lib/i18n';
import type { Language, TestimonialItem } from '../types';

interface Props {
  lang: Language;
  testimonials: TestimonialItem[];
}

export function TestimonialsPage({ lang, testimonials }: Props) {
  const t = UI_TEXT[lang];

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 space-y-3"
      >
        <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
          {t.sections.testimonialsTitle}
        </h1>
        <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
          {t.sections.testimonialsSubtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {testimonials.map((item, idx) => (
          <motion.blockquote
            key={item.id}
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.45, delay: idx * 0.06, ease: SHUTTER_EASE }}
            className="p-8 rounded-md bg-[#051F20] border border-[#163832] flex flex-col justify-between gap-8"
          >
            <p className="text-base leading-relaxed text-[#DAF1DE]/90">
              « {lang === 'fr' ? item.quoteFr : item.quoteEn} »
            </p>
            <footer className="border-t border-[#163832] pt-4 space-y-1">
              <p className="text-sm font-medium text-[#DAF1DE]">{item.authorName}</p>
              <p className="text-xs text-[#8EB69B]">
                {[lang === 'fr' ? item.roleFr : item.roleEn, item.projectRef]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </footer>
          </motion.blockquote>
        ))}
      </div>
    </section>
  );
}
