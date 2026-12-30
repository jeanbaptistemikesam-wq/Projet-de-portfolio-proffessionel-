import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { ArrowRight, KeyRound, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminClientSpaceTab } from '../components/admin/AdminClientSpaceTab';
import {
  AdminArticlesTab,
  AdminExperienceTab,
  AdminServicesTab,
  AdminTestimonialsTab,
} from '../components/admin/AdminContentTabs';
import { AdminNotificationsTab } from '../components/admin/AdminNotificationsTab';
import { AdminPhotosTab } from '../components/admin/AdminPhotosTab';
import {
  AdminMessagesTab,
  AdminProfileTab,
} from '../components/admin/AdminProfileAndMessagesTabs';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminThemeAndLangTab } from '../components/admin/AdminThemeAndLangTab';
import { checkCloudinaryStatus } from '../lib/cloudinary';
import { PHOTO_CATEGORIES } from '../lib/constants';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
} from '../lib/firebase';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import type {
  AdminNotification,
  AppSettings,
  ArticleItem,
  ClientLockedPhoto,
  ClientPhotoAdminRecord,
  ClientReviewItem,
  ContactMessage,
  CustomCategory,
  CustomLanguageRecord,
  ExperienceItem,
  Language,
  PhotoCommentItem,
  PhotoItem,
  PromoCodeRecord,
  ServiceItem,
  SiteProfile,
  SiteTheme,
  TestimonialItem,
} from '../types';

type AdminTab =
  | 'photos'
  | 'services'
  | 'experience'
  | 'testimonials'
  | 'articles'
  | 'profile'
  | 'clientSpace'
  | 'notifications'
  | 'messages'
  | 'themeLang'
  | 'settings';

interface Props {
  lang: Language;
  user: User | null;
  authReady: boolean;
  profile: SiteProfile | null;
  photos: PhotoItem[];
  photosFromFirestore: boolean;
  services: ServiceItem[];
  servicesFromFirestore: boolean;
  experience: ExperienceItem[];
  experienceFromFirestore: boolean;
  testimonials: TestimonialItem[];
  settings: AppSettings;
  siteTheme: SiteTheme;
  customCategories: CustomCategory[];
  customLanguages: CustomLanguageRecord[];
  activeLangCode: string;
  onSelectLangCode: (code: string) => void;
  codeUnlocked: boolean;
  onUnlockCode: () => void;
  onLockCode: () => void;
  onRefreshPublic: () => Promise<void>;
}

export function AdminPage({
  lang,
  user,
  authReady,
  profile,
  photos,
  photosFromFirestore,
  services,
  servicesFromFirestore,
  experience,
  experienceFromFirestore,
  testimonials,
  settings,
  siteTheme,
  customCategories,
  customLanguages,
  activeLangCode,
  onSelectLangCode,
  codeUnlocked,
  onUnlockCode,
  onLockCode,
  onRefreshPublic,
}: Props) {
  const t = UI_TEXT[lang].admin;
  const [tab, setTab] = useState<AdminTab>('photos');
  const [authError, setAuthError] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeChecking, setCodeChecking] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [allArticles, setAllArticles] = useState<ArticleItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [clientPhotos, setClientPhotos] = useState<ClientPhotoAdminRecord[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCodeRecord[]>([]);
  const [allClientReviews, setAllClientReviews] = useState<ClientReviewItem[]>([]);
  const [publicPhotoComments, setPublicPhotoComments] = useState<PhotoCommentItem[]>([]);

  const authorized = isAuthorizedAdmin(user);

  const handleVerifyAdminCode = async (e: FormEvent) => {
    e.preventDefault();
    setCodeError('');
    const trimmedEmail = emailInput.trim();
    const trimmedCode = codeInput.trim();
    if (!trimmedEmail || !trimmedCode) return;
    setCodeChecking(true);
    try {
      const res = await fetch('/api/admin/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, code: trimmedCode }),
      });
      if (res.ok) {
        setEmailInput('');
        setCodeInput('');
        onUnlockCode();
        return;
      }
      if (res.status === 429) {
        setCodeError(
          lang === 'fr'
            ? 'Trop de tentatives. Veuillez patienter quelques minutes.'
            : 'Too many attempts. Please wait a few minutes.'
        );
      } else {
        setCodeError(
          lang === 'fr'
            ? 'Adresse e-mail ou code du site incorrect.'
            : 'Incorrect email address or site code.'
        );
      }
    } catch {
      setCodeError(
        lang === 'fr'
          ? 'Impossible de vérifier les identifiants pour le moment.'
          : 'Unable to verify credentials right now.'
      );
    } finally {
      setCodeChecking(false);
    }
  };

  const loadAdminPrivateData = useCallback(async () => {
    if (!authorized) return;
    try {
      const [
        cloudStatus,
        articlesSnap,
        messagesSnap,
        clientPhotosSnap,
        clientAdminSnap,
        notifsSnap,
        promosSnap,
        reviewsSnap,
        commentsSnap,
      ] = await Promise.all([
        checkCloudinaryStatus(),
        getDocs(query(collection(db, 'articles'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'clientPhotos'), limit(100))),
        getDocs(query(collection(db, 'clientPhotoAdmin'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'promoCodes'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'clientReviews'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(
          query(collection(db, 'publicPhotoComments'), orderBy('createdAt', 'desc'), limit(100))
        ),
      ]);
      setCloudinaryConfigured(cloudStatus.configured);
      setAllArticles(
        articlesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArticleItem, 'id'>) }))
      );
      setMessages(
        messagesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
      );
      const publicById = new Map<string, ClientLockedPhoto>();
      for (const d of clientPhotosSnap.docs) {
        publicById.set(d.id, { id: d.id, ...(d.data() as Omit<ClientLockedPhoto, 'id'>) });
      }
      setClientPhotos(
        clientAdminSnap.docs.map((d) => {
          const adminData = d.data() as Omit<
            ClientPhotoAdminRecord,
            'id' | 'downloadCount' | 'publicConsent'
          >;
          const pub = publicById.get(d.id);
          return {
            id: d.id,
            ...adminData,
            downloadCount: pub?.downloadCount ?? 0,
            publicConsent: pub?.publicConsent ?? 'pending',
          };
        })
      );
      setNotifications(
        notifsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminNotification, 'id'>),
        }))
      );
      setPromoCodes(
        promosSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromoCodeRecord, 'id'>) }))
      );
      setAllClientReviews(
        reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientReviewItem, 'id'>) }))
      );
      setPublicPhotoComments(
        commentsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PhotoCommentItem, 'id'>) }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-private');
    }
  }, [authorized]);

  useEffect(() => {
    if (authorized) {
      void loadAdminPrivateData();
    }
  }, [authorized, loadAdminPrivateData]);

  const handleRefreshAll = async () => {
    await Promise.all([onRefreshPublic(), loadAdminPrivateData()]);
  };

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : lang === 'fr' ? 'Connexion impossible.' : 'Sign-in failed.'
      );
    }
  };

  if (!authReady) {
    return (
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-24 text-sm text-[#8EB69B]">
        {lang === 'fr' ? 'Vérification de la session...' : 'Checking session...'}
      </section>
    );
  }

  if (!codeUnlocked) {
    return (
      <section className="max-w-md mx-auto px-5 py-24">
        <form
          onSubmit={(e) => void handleVerifyAdminCode(e)}
          className="p-8 md:p-10 rounded-md bg-[#051F20] border border-[#163832] space-y-6"
        >
          <div className="w-11 h-11 rounded border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B]">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-semibold text-[#DAF1DE]">{t.title}</h1>
            <p className="text-sm text-[#8EB69B] leading-relaxed">
              {lang === 'fr'
                ? 'Entrez votre adresse e-mail autorisée et le code du site pour accéder à l’administration.'
                : 'Enter your authorized email address and the site code to access administration.'}
            </p>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-access-email" className="block text-xs text-[#8EB69B]">
                {lang === 'fr' ? 'Adresse e-mail administrateur' : 'Administrator email'}
              </label>
              <input
                id="admin-access-email"
                type="email"
                autoComplete="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="votre@email.com"
                className="w-full min-h-[44px] px-4 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="admin-access-code" className="block text-xs text-[#8EB69B]">
                {lang === 'fr' ? 'Code du site' : 'Site code'}
              </label>
              <input
                id="admin-access-code"
                type="password"
                autoComplete="off"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-4 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] tracking-widest outline-none"
              />
            </div>
          </div>
          {codeError && (
            <p role="alert" className="text-xs text-red-300">
              {codeError}
            </p>
          )}
          <button
            type="submit"
            disabled={codeChecking || !emailInput.trim() || !codeInput.trim()}
            className="min-h-[44px] w-full px-5 py-3 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 rounded transition-colors cursor-pointer"
          >
            {codeChecking
              ? lang === 'fr' ? 'Vérification...' : 'Checking...'
              : lang === 'fr' ? 'Accéder à l’administration' : 'Enter administration'}
          </button>
        </form>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-lg mx-auto px-5 py-24 space-y-6">
        <div className="p-8 md:p-10 rounded-md bg-[#051F20] border border-[#163832] space-y-6">
          <div className="w-11 h-11 rounded border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-semibold text-[#DAF1DE]">{t.title}</h1>
            <p className="text-sm text-[#8EB69B] leading-relaxed">{t.subtitle}</p>
            <p className="text-xs text-[#8EB69B]/80">
              {lang === 'fr' ? 'Compte autorisé :' : 'Authorized account:'} {ADMIN_EMAIL}
            </p>
          </div>
          {authError && (
            <p role="alert" className="text-xs text-red-300">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void handleSignIn()}
            className="min-h-[44px] w-full px-5 py-3 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded transition-colors cursor-pointer"
          >
            {t.signInButton}
          </button>
        </div>
      </section>
    );
  }

  if (!authorized) {
    return (
      <section className="max-w-lg mx-auto px-5 py-24">
        <div className="p-8 rounded-md bg-[#051F20] border border-red-400/40 space-y-5">
          <h1 className="font-display text-3xl font-semibold text-[#DAF1DE]">
            {t.unauthorizedTitle}
          </h1>
          <p className="text-sm text-[#DAF1DE]/80 leading-relaxed">{t.unauthorizedBody}</p>
          <p className="text-xs text-[#8EB69B]">{user.email}</p>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="min-h-[42px] px-4 py-2 text-sm font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded cursor-pointer inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {t.signOut}
          </button>
        </div>
      </section>
    );
  }

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const tabKeys: AdminTab[] = [
    'photos',
    'services',
    'experience',
    'testimonials',
    'articles',
    'profile',
    'clientSpace',
    'notifications',
    'messages',
    'themeLang',
    'settings',
  ];

  const emptyCategories = PHOTO_CATEGORIES.filter(
    (cat) => !photos.some((p) => p.category === cat)
  );
  const missingItems: { id: string; label: string; targetTab: AdminTab }[] = [
    ...(!profile?.portraitUrl
      ? [
          {
            id: 'portrait',
            label: lang === 'fr' ? 'Portrait officiel (Accueil)' : 'Official portrait (Home)',
            targetTab: 'profile' as AdminTab,
          },
        ]
      : []),
    ...(!profile?.cvUrl
      ? [
          {
            id: 'cv',
            label: lang === 'fr' ? 'CV téléchargeable (PDF)' : 'Downloadable CV (PDF)',
            targetTab: 'profile' as AdminTab,
          },
        ]
      : []),
    ...(emptyCategories.length > 0
      ? [
          {
            id: 'photos',
            label:
              lang === 'fr'
                ? `Photos manquantes : ${emptyCategories.map((c) => CATEGORY_LABELS[c].fr).join(', ')}`
                : `Missing photos: ${emptyCategories.map((c) => CATEGORY_LABELS[c].en).join(', ')}`,
            targetTab: 'photos' as AdminTab,
          },
        ]
      : []),
    ...(!experience.some((e) => e.kind === 'education')
      ? [
          {
            id: 'education',
            label: lang === 'fr' ? 'Formations et diplômes (optionnel)' : 'Education & diplomas (optional)',
            targetTab: 'experience' as AdminTab,
          },
        ]
      : []),
    ...(testimonials.length === 0 && allClientReviews.length === 0
      ? [
          {
            id: 'testimonials',
            label: lang === 'fr' ? 'Témoignages clients (en attente d’avis)' : 'Client testimonials (no reviews yet)',
            targetTab: 'testimonials' as AdminTab,
          },
        ]
      : []),
    ...(!allArticles.some((a) => a.published)
      ? [
          {
            id: 'articles',
            label: lang === 'fr' ? 'Articles de blog (masqué tant que vide)' : 'Blog articles (hidden while empty)',
            targetTab: 'articles' as AdminTab,
          },
        ]
      : []),
  ];

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-12 md:py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#163832] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl md:text-5xl font-bold text-[#DAF1DE]">{t.title}</h1>
          <p className="text-xs text-[#8EB69B]">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLockCode}
            className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#163832] text-[#8EB69B] hover:text-[#DAF1DE] hover:bg-[#0B2B26] rounded inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'fr' ? 'Verrouiller' : 'Lock'}
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {t.signOut}
          </button>
        </div>
      </div>

      {/* Cloudinary readiness notice */}
      <div
        className={`p-4 rounded-md border text-xs leading-relaxed ${
          cloudinaryConfigured
            ? 'border-[#235347] bg-[#051F20] text-[#8EB69B]'
            : 'border-amber-500/35 bg-amber-950/20 text-amber-200'
        }`}
      >
        {cloudinaryConfigured ? t.cloudinaryReady : t.cloudinaryMissing}
      </div>

      {/* Missing info quick-add checklist */}
      {missingItems.length > 0 && (
        <div className="p-5 md:p-6 rounded-md bg-[#051F20] border border-[#163832] space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
              {lang === 'fr' ? 'Informations à compléter manuellement' : 'Missing details to add manually'}
            </h2>
            <p className="text-xs text-[#8EB69B]">
              {lang === 'fr'
                ? 'Cliquez sur un élément pour ouvrir directement le formulaire correspondant (upload Cloudinary ou URL HTTPS manuelle).'
                : 'Click any item to jump straight to its form (Cloudinary upload or manual HTTPS URL).'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {missingItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.targetTab)}
                className="min-h-[42px] px-3.5 py-2 rounded border border-[#163832] bg-[#0A0A0A]/60 hover:border-[#235347] hover:bg-[#0B2B26] text-left text-xs text-[#DAF1DE] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8EB69B] shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-md bg-[#051F20] border border-[#163832]">
        {tabKeys.map((key) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#235347] text-[#DAF1DE]'
                  : 'text-[#8EB69B] hover:text-[#DAF1DE] hover:bg-[#0B2B26]'
              }`}
            >
              {t.tabs[key]}
              {key === 'messages' && unreadCount > 0 && (
                <span className="ml-1.5 text-xs tabular-nums">({unreadCount})</span>
              )}
              {key === 'notifications' && unreadNotifCount > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#DAF1DE] text-[#0A0A0A] text-[10px] font-semibold tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'photos' && (
        <AdminPhotosTab
          lang={lang}
          photos={photos}
          customCategories={customCategories}
          isFromFirestore={photosFromFirestore}
          cloudinaryConfigured={cloudinaryConfigured}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'services' && (
        <AdminServicesTab
          lang={lang}
          services={services}
          isFromFirestore={servicesFromFirestore}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'experience' && (
        <AdminExperienceTab
          lang={lang}
          items={experience}
          isFromFirestore={experienceFromFirestore}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'testimonials' && (
        <AdminTestimonialsTab
          lang={lang}
          testimonials={testimonials}
          clientReviews={allClientReviews}
          publicComments={publicPhotoComments}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'articles' && (
        <AdminArticlesTab
          lang={lang}
          articles={allArticles}
          cloudinaryConfigured={cloudinaryConfigured}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'profile' && (
        <AdminProfileTab
          lang={lang}
          profile={profile}
          cloudinaryConfigured={cloudinaryConfigured}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'clientSpace' && (
        <AdminClientSpaceTab
          lang={lang}
          clientPhotos={clientPhotos}
          settings={settings}
          cloudinaryConfigured={cloudinaryConfigured}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'notifications' && (
        <AdminNotificationsTab
          lang={lang}
          notifications={notifications}
          promoCodes={promoCodes}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'messages' && (
        <AdminMessagesTab
          lang={lang}
          messages={messages}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'themeLang' && (
        <AdminThemeAndLangTab
          lang={lang}
          theme={siteTheme}
          customLanguages={customLanguages}
          activeLangCode={activeLangCode}
          onSelectLangCode={onSelectLangCode}
          onRefresh={handleRefreshAll}
        />
      )}
      {tab === 'settings' && (
        <AdminSettingsTab lang={lang} settings={settings} onRefresh={handleRefreshAll} />
      )}
    </section>
  );
}
