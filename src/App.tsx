import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_EXPERIENCE,
  DEFAULT_PHOTOS,
  DEFAULT_SERVICES,
  IDENTITY,
  OFFICIAL_PORTRAIT_URL,
} from './lib/constants';
import { auth, db, handleFirestoreError, isAuthorizedAdmin, OperationType } from './lib/firebase';
import { UI_TEXT } from './lib/i18n';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { BlogPage } from './pages/BlogPage';
import { ClientSpacePage } from './pages/ClientSpacePage';
import { ContactPage } from './pages/ContactPage';
import { ExperiencePage } from './pages/ExperiencePage';
import { HomePage } from './pages/HomePage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ServicesPage } from './pages/ServicesPage';
import { TestimonialsPage } from './pages/TestimonialsPage';
import type {
  AppSettings,
  ArticleItem,
  ClientReviewItem,
  ExperienceItem,
  Language,
  PageRoute,
  PhotoCategory,
  PhotoItem,
  ServiceItem,
  SiteProfile,
  TestimonialItem,
} from './types';

const VALID_ROUTES = new Set<PageRoute>([
  'home',
  'about',
  'services',
  'portfolio',
  'experience',
  'testimonials',
  'blog',
  'client',
  'contact',
  'admin',
]);

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('jm_lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'fr';
}

function readHashRoute(): PageRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0] as PageRoute;
  return VALID_ROUTES.has(hash) ? hash : 'home';
}

export default function App() {
  const [lang, setLang] = useState<Language>(readInitialLanguage);
  const [route, setRoute] = useState<PageRoute>(readHashRoute);
  const [portfolioCategory, setPortfolioCategory] = useState<PhotoCategory | 'all'>('all');
  const [preselectedService, setPreselectedService] = useState('');
  const [prefilledPromo, setPrefilledPromo] = useState('');
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [firestoreServices, setFirestoreServices] = useState<ServiceItem[]>([]);
  const [firestoreExperience, setFirestoreExperience] = useState<ExperienceItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [clientReviews, setClientReviews] = useState<ClientReviewItem[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<ArticleItem[]>([]);

  const [lightboxState, setLightboxState] = useState<{
    items: PhotoItem[];
    index: number;
  } | null>(null);

  const services = useMemo<ServiceItem[]>(
    () => (firestoreServices.length > 0 ? firestoreServices : DEFAULT_SERVICES),
    [firestoreServices]
  );
  const experience = useMemo<ExperienceItem[]>(
    () => (firestoreExperience.length > 0 ? firestoreExperience : DEFAULT_EXPERIENCE),
    [firestoreExperience]
  );
  const effectivePhotos = useMemo<PhotoItem[]>(
    () => (photos.length > 0 ? photos : DEFAULT_PHOTOS),
    [photos]
  );
  const effectiveProfile = useMemo<SiteProfile>(
    () => ({
      portraitUrl: profile?.portraitUrl?.trim() || OFFICIAL_PORTRAIT_URL,
      portraitPublicId: profile?.portraitPublicId || '',
      cvUrl: profile?.cvUrl || '',
      cvPublicId: profile?.cvPublicId || '',
      cvFileName: profile?.cvFileName || '',
      bioFr: profile?.bioFr || IDENTITY.bioFr,
      bioEn: profile?.bioEn || IDENTITY.bioEn,
      availabilityFr: profile?.availabilityFr || '',
      availabilityEn: profile?.availabilityEn || '',
      updatedAt: profile?.updatedAt ?? null,
    }),
    [profile]
  );

  const showTestimonials = true;
  const showBlog = publishedArticles.length > 0;
  const adminUser = isAuthorizedAdmin(user);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadPublicData = useCallback(async () => {
    const [
      profileRes,
      settingsRes,
      photosRes,
      servicesRes,
      expRes,
      testimonialsRes,
      reviewsRes,
      articlesRes,
    ] = await Promise.allSettled([
      getDoc(doc(db, 'siteProfile', 'main')),
      getDoc(doc(db, 'appSettings', 'main')),
      getDocs(query(collection(db, 'photos'), orderBy('sortOrder', 'asc'), limit(100))),
      getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'), limit(30))),
      getDocs(query(collection(db, 'experience'), orderBy('sortOrder', 'asc'), limit(50))),
      getDocs(query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(
        query(collection(db, 'clientReviews'), where('approved', '==', true), limit(50))
      ),
      getDocs(
        query(collection(db, 'articles'), where('published', '==', true), limit(50))
      ),
    ]);

    if (profileRes.status === 'fulfilled' && profileRes.value.exists()) {
      setProfile(profileRes.value.data() as SiteProfile);
    } else if (profileRes.status === 'rejected') {
      try {
        handleFirestoreError(profileRes.reason, OperationType.GET, 'siteProfile/main');
      } catch {
        // Logged cleanly; keep defaults
      }
    }

    if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
      const data = settingsRes.value.data() as Partial<AppSettings>;
      setAppSettings({
        ...DEFAULT_APP_SETTINGS,
        ...data,
        puzzleGridSize: data.puzzleGridSize === 4 ? 4 : 3,
      });
    }

    if (photosRes.status === 'fulfilled') {
      setPhotos(
        photosRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PhotoItem, 'id'>) }))
      );
    }

    if (servicesRes.status === 'fulfilled') {
      setFirestoreServices(
        servicesRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      );
    }

    if (expRes.status === 'fulfilled') {
      setFirestoreExperience(
        expRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExperienceItem, 'id'>) }))
      );
    }

    if (testimonialsRes.status === 'fulfilled') {
      setTestimonials(
        testimonialsRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TestimonialItem, 'id'>),
        }))
      );
    }

    if (reviewsRes.status === 'fulfilled') {
      const sortedReviews = reviewsRes.value.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClientReviewItem, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setClientReviews(sortedReviews);
    }

    if (articlesRes.status === 'fulfilled') {
      const sorted = articlesRes.value.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ArticleItem, 'id'>) }))
        .sort((a, b) => {
          const aTime = a.publishedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
          const bTime = b.publishedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
          return bTime - aTime;
        });
      setPublishedArticles(sorted);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Keep hash navigation synchronized with browser Back/Forward
  useEffect(() => {
    const onHashChange = () => {
      setRoute(readHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Update <html lang> and document title for SEO & accessibility
  useEffect(() => {
    document.documentElement.lang = lang;
    const t = UI_TEXT[lang];
    const pageName = route === 'home' ? '' : `${t.nav[route]} — `;
    document.title = `${pageName}${IDENTITY.fullName} | ${
      lang === 'fr' ? 'Photographe à Gonaïves, Haïti' : 'Photographer in Gonaïves, Haiti'
    }`;
  }, [lang, route]);

  const handleToggleLang = () => {
    const next: Language = lang === 'fr' ? 'en' : 'fr';
    setLang(next);
    try {
      localStorage.setItem('jm_lang', next);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleNavigate = (
    target: PageRoute,
    opts?: { service?: string; category?: PhotoCategory | 'all'; articleSlug?: string }
  ) => {
    if (opts?.service !== undefined) setPreselectedService(opts.service);
    if (opts?.category !== undefined) setPortfolioCategory(opts.category);
    if (opts?.articleSlug !== undefined) setActiveArticleSlug(opts.articleSlug);
    if (target === 'blog' && opts?.articleSlug === undefined) setActiveArticleSlug(null);

    const safeTarget: PageRoute =
      (target === 'testimonials' && !showTestimonials) || (target === 'blog' && !showBlog)
        ? 'home'
        : target;

    setRoute(safeTarget);
    window.location.hash = safeTarget === 'home' ? '' : `#/${safeTarget}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeRoute: PageRoute =
    (route === 'testimonials' && !showTestimonials) || (route === 'blog' && !showBlog)
      ? 'home'
      : route;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#DAF1DE]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#DAF1DE] focus:text-[#0A0A0A] focus:rounded"
        >
          {lang === 'fr' ? 'Aller au contenu principal' : 'Skip to main content'}
        </a>

        <Navbar
          lang={lang}
          currentRoute={activeRoute}
          onNavigate={(r) => handleNavigate(r)}
          onToggleLang={handleToggleLang}
          showTestimonials={showTestimonials}
          showBlog={showBlog}
          showClientSpace={appSettings.clientSpaceEnabled || adminUser}
        />

        <main id="main-content" className="flex-1 w-full">
          {activeRoute === 'home' && (
            <HomePage
              lang={lang}
              profile={effectiveProfile}
              services={services}
              photos={effectivePhotos}
              testimonials={testimonials}
              clientReviews={clientReviews}
              articles={publishedArticles}
              settings={appSettings}
              onUsePromoCode={(code) => {
                setPrefilledPromo(code);
                handleNavigate('contact');
              }}
              onNavigate={handleNavigate}
              onOpenLightbox={(items, index) => setLightboxState({ items, index })}
            />
          )}

          {activeRoute === 'about' && (
            <AboutPage lang={lang} profile={effectiveProfile} onNavigate={(r) => handleNavigate(r)} />
          )}

          {activeRoute === 'services' && (
            <ServicesPage lang={lang} services={services} onNavigate={handleNavigate} />
          )}

          {activeRoute === 'portfolio' && (
            <PortfolioPage
              lang={lang}
              photos={effectivePhotos}
              activeCategory={portfolioCategory}
              onChangeCategory={setPortfolioCategory}
              onOpenLightbox={(items, index) => setLightboxState({ items, index })}
            />
          )}

          {activeRoute === 'experience' && (
            <ExperiencePage lang={lang} items={experience} profile={effectiveProfile} />
          )}

          {activeRoute === 'testimonials' && showTestimonials && (
            <TestimonialsPage
              lang={lang}
              testimonials={testimonials}
              clientReviews={clientReviews}
              isAdmin={adminUser}
              onRefresh={loadPublicData}
            />
          )}

          {activeRoute === 'blog' && showBlog && (
            <BlogPage
              lang={lang}
              articles={publishedArticles}
              activeSlug={activeArticleSlug}
              onSelectArticle={setActiveArticleSlug}
            />
          )}

          {activeRoute === 'client' && (
            <ClientSpacePage lang={lang} settings={appSettings} isAdmin={adminUser} />
          )}

          {activeRoute === 'contact' && (
            <ContactPage
              lang={lang}
              services={services}
              preselectedService={preselectedService}
              prefilledPromo={prefilledPromo}
            />
          )}

          {activeRoute === 'admin' && (
            <AdminPage
              lang={lang}
              user={user}
              authReady={authReady}
              profile={effectiveProfile}
              photos={effectivePhotos}
              photosFromFirestore={photos.length > 0}
              services={services}
              servicesFromFirestore={firestoreServices.length > 0}
              experience={experience}
              experienceFromFirestore={firestoreExperience.length > 0}
              testimonials={testimonials}
              settings={appSettings}
              onRefreshPublic={loadPublicData}
            />
          )}
        </main>

        <Footer
          lang={lang}
          onNavigate={(r) => handleNavigate(r)}
          showTestimonials={showTestimonials}
          showBlog={showBlog}
          showClientSpace={appSettings.clientSpaceEnabled || adminUser}
        />

        {lightboxState && (
          <LightboxModal
            photos={lightboxState.items}
            index={lightboxState.index}
            lang={lang}
            isAdmin={adminUser}
            onClose={() => setLightboxState(null)}
            onChangeIndex={(nextIndex) =>
              setLightboxState((prev) => (prev ? { ...prev, index: nextIndex } : null))
            }
          />
        )}
      </div>
    </MotionConfig>
  );
}
