import { ArrowUpRight, Lock } from 'lucide-react';
import { IDENTITY } from '../lib/constants';
import { UI_TEXT } from '../lib/i18n';
import type { Language, PageRoute } from '../types';

interface Props {
  lang: Language;
  onNavigate: (route: PageRoute) => void;
  showTestimonials: boolean;
  showBlog: boolean;
  showClientSpace: boolean;
}

export function Footer({ lang, onNavigate, showTestimonials, showBlog, showClientSpace }: Props) {
  const t = UI_TEXT[lang];
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#163832] bg-[#0A0A0A] mt-20">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#163832]/80">
          <div className="md:col-span-5 space-y-3">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#DAF1DE]">
              {IDENTITY.fullName}
            </h2>
            <p className="text-sm text-[#8EB69B] max-w-sm leading-relaxed">
              {t.brandRole} · {lang === 'fr' ? IDENTITY.locationFr : IDENTITY.locationEn}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-medium tracking-wider text-[#8EB69B]">
              {lang === 'fr' ? 'Navigation' : 'Navigation'}
            </p>
            <ul className="space-y-2 text-sm">
              {(['home', 'about', 'services', 'portfolio', 'experience', 'contact'] as PageRoute[]).map((route) => (
                <li key={route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route)}
                    className="text-[#DAF1DE]/80 hover:text-[#DAF1DE] transition-colors cursor-pointer"
                  >
                    {t.nav[route]}
                  </button>
                </li>
              ))}
              {showClientSpace && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('client')}
                    className="text-[#DAF1DE]/80 hover:text-[#DAF1DE] transition-colors cursor-pointer"
                  >
                    {t.nav.client}
                  </button>
                </li>
              )}
              {showTestimonials && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('testimonials')}
                    className="text-[#DAF1DE]/80 hover:text-[#DAF1DE] transition-colors cursor-pointer"
                  >
                    {t.nav.testimonials}
                  </button>
                </li>
              )}
              {showBlog && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('blog')}
                    className="text-[#DAF1DE]/80 hover:text-[#DAF1DE] transition-colors cursor-pointer"
                  >
                    {t.nav.blog}
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-medium tracking-wider text-[#8EB69B]">
              {t.contactForm.directDetails}
            </p>
            <div className="space-y-2 text-sm">
              <div>
                <a
                  href={`mailto:${IDENTITY.email}`}
                  className="text-[#DAF1DE]/90 hover:text-[#8EB69B] transition-colors break-all"
                >
                  {IDENTITY.email}
                </a>
              </div>
              <div>
                <a
                  href={IDENTITY.phoneHref}
                  className="text-[#DAF1DE]/90 hover:text-[#8EB69B] transition-colors tabular-nums"
                >
                  {IDENTITY.phoneDisplay}
                </a>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <a
                  href={IDENTITY.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#8EB69B] hover:text-[#DAF1DE] transition-colors"
                >
                  Instagram ({IDENTITY.instagramHandle})
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={IDENTITY.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#8EB69B] hover:text-[#DAF1DE] transition-colors"
                >
                  Facebook ({IDENTITY.facebookName})
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8EB69B]">
          <p>
            © {year} {IDENTITY.fullName}. {t.footer.rights}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-[#8EB69B] hover:text-[#DAF1DE] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {t.footer.adminLink}
          </button>
        </div>
      </div>
    </footer>
  );
}
