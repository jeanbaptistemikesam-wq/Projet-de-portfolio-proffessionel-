import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SHUTTER_EASE } from '../components/PhotoMotion';
import { ServiceIcon } from '../components/ServiceIcon';
import { UI_TEXT } from '../lib/i18n';
import type { Language, PageRoute, ServiceItem } from '../types';

interface Props {
  lang: Language;
  services: ServiceItem[];
  onNavigate: (route: PageRoute, opts?: { service?: string }) => void;
}

export function ServicesPage({ lang, services, onNavigate }: Props) {
  const t = UI_TEXT[lang];

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 space-y-3"
      >
        <p className="text-xs tracking-[0.14em] text-[#8EB69B]">
          {lang === 'fr' ? 'Prestations sur devis' : 'Custom quote commissions'}
        </p>
        <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
          {t.sections.servicesTitle}
        </h1>
        <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
          {t.sections.servicesSubtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service, idx) => {
          const title = lang === 'fr' ? service.titleFr : service.titleEn;
          const description = lang === 'fr' ? service.descriptionFr : service.descriptionEn;
          const deliverables = lang === 'fr' ? service.deliverablesFr : service.deliverablesEn;
          return (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.42, delay: idx * 0.055, ease: SHUTTER_EASE }}
              className="group relative overflow-hidden flex flex-col justify-between gap-8 p-8 rounded-md bg-[#051F20] border border-[#163832] hover:border-[#235347] transition-colors"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#8EB69B] scale-x-0 origin-left transition-transform duration-300 ease-out group-hover:scale-x-100"
              />
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B] transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-105">
                    <ServiceIcon name={service.icon} />
                  </div>
                  <span className="text-xs text-[#8EB69B] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="space-y-2.5">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-[#DAF1DE]">
                    {title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#DAF1DE]/85">{description}</p>
                </div>
                {deliverables && (
                  <p className="text-xs text-[#8EB69B] border-t border-[#163832] pt-4 leading-relaxed">
                    {deliverables}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('contact', { service: title })}
                className="min-h-[44px] w-full px-4 py-2.5 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {t.serviceCta}
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
