import { motion } from 'framer-motion';
import { Download } from 'lucide-react';
import { FilmTimelineRail, SHUTTER_EASE } from '../components/PhotoMotion';
import { UI_TEXT } from '../lib/i18n';
import { isSafeHttpsUrl } from '../lib/validation';
import type { ExperienceItem, Language, SiteProfile } from '../types';

interface Props {
  lang: Language;
  items: ExperienceItem[];
  profile: SiteProfile | null;
}

const KIND_LABELS: Record<ExperienceItem['kind'], Record<Language, string>> = {
  experience: { fr: 'Expérience', en: 'Experience' },
  milestone: { fr: 'Étape', en: 'Milestone' },
  education: { fr: 'Formation', en: 'Education' },
};

export function ExperiencePage({ lang, items, profile }: Props) {
  const t = UI_TEXT[lang];
  const hasCv = Boolean(profile?.cvUrl && isSafeHttpsUrl(profile.cvUrl));
  const hasEducation = items.some((i) => i.kind === 'education');

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div className="space-y-3">
          <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
            {t.sections.experienceTitle}
          </h1>
          <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
            {t.sections.experienceSubtitle}
          </p>
        </div>

        {hasCv && profile?.cvUrl && (
          <a
            href={profile.cvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 py-2.5 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {t.sections.downloadCv}
          </a>
        )}
      </motion.div>

      <div className="relative pl-6 md:pl-10">
        <FilmTimelineRail className="absolute left-0 top-2 bottom-2" />
        <ol className="divide-y divide-[#163832] border-t border-b border-[#163832]">
          {items.map((item, idx) => {
            const period = lang === 'fr' ? item.periodFr : item.periodEn;
            const title = lang === 'fr' ? item.titleFr : item.titleEn;
            const org = lang === 'fr' ? item.organizationFr : item.organizationEn;
            const desc = lang === 'fr' ? item.descriptionFr : item.descriptionEn;
            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: SHUTTER_EASE }}
                className="py-9 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
              >
                <div className="md:col-span-3 space-y-1">
                  <p className="text-xs text-[#8EB69B] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <p className="text-sm font-medium text-[#DAF1DE] tabular-nums">{period}</p>
                  <p className="text-xs text-[#8EB69B]">{KIND_LABELS[item.kind][lang]}</p>
                </div>
                <div className="md:col-span-9 space-y-2">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-[#DAF1DE]">
                    {title}
                  </h2>
                  {org && <p className="text-sm text-[#8EB69B]">{org}</p>}
                  <p className="text-sm md:text-base leading-relaxed text-[#DAF1DE]/85 max-w-2xl pt-1">
                    {desc}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>

      {!hasEducation && (
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, ease: SHUTTER_EASE }}
          className="rounded-md border border-dashed border-[#235347] bg-[#051F20]/50 p-6 text-sm text-[#8EB69B]"
        >
          {t.sections.educationEmptyNote}
        </motion.div>
      )}
    </section>
  );
}
