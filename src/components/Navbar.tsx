import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { IDENTITY } from '../lib/constants';
import { UI_TEXT, getCustomTextValue } from '../lib/i18n';
import type { CustomLanguageRecord, Language, PageRoute } from '../types';
import { ExposureScrollMeter } from './PhotoMotion';

interface Props {
  lang: Language;
  activeLangCode?: string;
  customLanguages?: CustomLanguageRecord[];
  onSelectLangCode?: (code: string) => void;
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onToggleLang: () => void;
  showTestimonials: boolean;
  showBlog: boolean;
  showClientSpace: boolean;
}

export function Navbar({
  lang,
  activeLangCode,
  customLanguages = [],
  onSelectLangCode,
  currentRoute,
  onNavigate,
  onToggleLang,
  showTestimonials,
  showBlog,
  showClientSpace,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_TEXT[lang];
  const currentCode = activeLangCode || lang;
  const navLabel = (key: keyof typeof t.nav) =>
    getCustomTextValue(currentCode, customLanguages, 'nav', key, t.nav[key]);

  const links: { route: PageRoute; label: string }[] = [
    { route: 'home', label: navLabel('home') },
    { route: 'about', label: navLabel('about') },
    { route: 'services', label: navLabel('services') },
    { route: 'portfolio', label: navLabel('portfolio') },
    { route: 'experience', label: navLabel('experience') },
    ...(showClientSpace ? [{ route: 'client' as PageRoute, label: navLabel('client') }] : []),
    ...(showTestimonials ? [{ route: 'testimonials' as PageRoute, label: navLabel('testimonials') }] : []),
    ...(showBlog ? [{ route: 'blog' as PageRoute, label: navLabel('blog') }] : []),
  ];

  const handleLink = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#163832]/80">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 h-16 md:h-[72px] flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-xl md:text-2xl font-semibold tracking-tight text-[#DAF1DE] hover:text-[#8EB69B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={IDENTITY.fullName}
        >
          {IDENTITY.fullName}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label={lang === 'fr' ? 'Navigation principale' : 'Primary navigation'}
          className="hidden lg:flex items-center gap-6 text-sm"
        >
          {links.map((link) => {
            const active = currentRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleLink(link.route)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#DAF1DE]' : 'text-[#8EB69B] hover:text-[#DAF1DE]'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#8EB69B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Primary Action */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {customLanguages.length > 0 && onSelectLangCode ? (
            <select
              value={currentCode}
              onChange={(e) => onSelectLangCode(e.target.value)}
              aria-label={lang === 'fr' ? 'Choisir la langue' : 'Select language'}
              className="px-2.5 py-1.5 text-xs font-medium tracking-wider bg-[#051F20] text-[#DAF1DE] border border-[#163832] hover:border-[#235347] rounded outline-none cursor-pointer"
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
              {customLanguages.map((cl) => (
                <option key={cl.code} value={cl.code}>
                  {cl.code.toUpperCase()}
                </option>
              ))}
            </select>
          ) : (
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1.5 text-xs font-medium tracking-wider text-[#8EB69B] hover:text-[#DAF1DE] transition-colors whitespace-nowrap shrink-0 cursor-pointer border border-[#163832] hover:border-[#235347] rounded"
              aria-label={lang === 'fr' ? 'Switch language to English' : 'Passer la langue en français'}
            >
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleLink('contact')}
            className="px-4 py-2 text-xs font-medium tracking-wide bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {navLabel('quote')}
          </button>
        </div>

        {/* Mobile controls */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {customLanguages.length > 0 && onSelectLangCode ? (
            <select
              value={currentCode}
              onChange={(e) => onSelectLangCode(e.target.value)}
              aria-label={lang === 'fr' ? 'Choisir la langue' : 'Select language'}
              className="min-h-[44px] px-2 text-xs font-medium bg-[#051F20] text-[#DAF1DE] border border-[#163832] rounded cursor-pointer"
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
              {customLanguages.map((cl) => (
                <option key={cl.code} value={cl.code}>
                  {cl.code.toUpperCase()}
                </option>
              ))}
            </select>
          ) : (
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[44px] min-w-[44px] px-2.5 text-xs font-medium text-[#8EB69B] hover:text-[#DAF1DE] border border-[#163832] rounded transition-colors cursor-pointer"
              aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            >
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#DAF1DE] border border-[#163832] rounded cursor-pointer"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? (lang === 'fr' ? 'Fermer le menu' : 'Close menu') : (lang === 'fr' ? 'Ouvrir le menu' : 'Open menu')}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label={lang === 'fr' ? 'Menu mobile' : 'Mobile menu'}
          className="lg:hidden bg-[#051F20] border-t border-[#163832] px-5 py-4 flex flex-col gap-1"
        >
          {links.map((link) => {
            const active = currentRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleLink(link.route)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] text-left px-3 rounded text-base font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#163832] text-[#DAF1DE]'
                    : 'text-[#8EB69B] hover:bg-[#0B2B26] hover:text-[#DAF1DE]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleLink('contact')}
            className="mt-3 min-h-[44px] px-4 py-2.5 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded transition-colors cursor-pointer"
          >
            {t.nav.quote}
          </button>
        </nav>
      )}
      <ExposureScrollMeter />
    </header>
  );
}
