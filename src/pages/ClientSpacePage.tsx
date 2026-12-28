import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import {
  Check,
  Download,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SHUTTER_EASE, ViewfinderFrame } from '../components/PhotoMotion';
import { db } from '../lib/firebase';
import {
  clampString,
  getDownloadableUrl,
  isSafeAssetUrl,
  LIMITS,
  normalizeAccessCode,
  optimizeCloudinaryUrl,
  sha256Hex,
} from '../lib/validation';
import type {
  AppSettings,
  ClientGallery,
  ClientPhotoItem,
  Language,
  PublicConsent,
} from '../types';

interface Props {
  lang: Language;
  settings: AppSettings;
}

export function ClientSpacePage({ lang, settings }: Props) {
  const [codeInput, setCodeInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState('');

  const [codeHash, setCodeHash] = useState('');
  const [gallery, setGallery] = useState<ClientGallery | null>(null);
  const [photos, setPhotos] = useState<ClientPhotoItem[]>([]);

  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [savingConsent, setSavingConsent] = useState(false);
  const [consentSavedNotice, setConsentSavedNotice] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const emitNotification = async (payload: {
    kind: 'photo_download' | 'consent_update';
    photoTitle: string;
    detail: string;
    consentValue: '' | PublicConsent;
  }) => {
    if (!gallery) return;
    try {
      const notifRef = doc(collection(db, 'notifications'));
      await setDoc(notifRef, {
        kind: payload.kind,
        galleryId: clampString(gallery.galleryId, LIMITS.id),
        clientName: clampString(gallery.clientName, LIMITS.clientName),
        photoTitle: clampString(payload.photoTitle, LIMITS.photoTitle),
        detail: clampString(payload.detail, LIMITS.notifDetail),
        consentValue: payload.consentValue,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Notification write skipped:', err);
    }
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setConsentSavedNotice('');

    const normalized = normalizeAccessCode(codeInput);
    if (normalized.length < LIMITS.accessCodeMin || normalized.length > LIMITS.accessCodeMax) {
      setError(
        lang === 'fr'
          ? 'Veuillez saisir le code d’accès complet fourni par le photographe.'
          : 'Please enter the complete access code provided by the photographer.'
      );
      return;
    }

    setUnlocking(true);
    try {
      const hash = await sha256Hex(normalized);
      const galSnap = await getDoc(doc(db, 'clientGalleries', hash));
      if (!galSnap.exists()) {
        setError(
          lang === 'fr'
            ? 'Code introuvable ou galerie désactivée. Vérifiez votre code auprès de Mike Sam.'
            : 'Code not found or gallery disabled. Please verify your code with Mike Sam.'
        );
        return;
      }

      const galData = galSnap.data() as ClientGallery;
      if (!galData.active) {
        setError(
          lang === 'fr'
            ? 'Cette galerie privée est temporairement désactivée.'
            : 'This private gallery is currently disabled.'
        );
        return;
      }

      const photosSnap = await getDocs(
        query(collection(db, 'clientGalleries', hash, 'photos'), orderBy('sortOrder', 'asc'))
      );
      const photoList = photosSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ClientPhotoItem, 'id'>),
      }));

      setCodeHash(hash);
      setGallery(galData);
      setPhotos(photoList);
      setFeedbackDraft(galData.clientFeedback || '');
    } catch {
      setError(
        lang === 'fr'
          ? 'Impossible d’ouvrir cette galerie. Vérifiez votre code d’accès.'
          : 'Unable to open this gallery. Please verify your access code.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleDownloadPhoto = async (photo: ClientPhotoItem) => {
    if (!gallery || !codeHash || !gallery.allowDownload || !isSafeAssetUrl(photo.imageUrl)) return;
    setDownloadingId(photo.id);
    try {
      const downloadUrl = getDownloadableUrl(photo.imageUrl);
      const fileName = photo.fileName || `${photo.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.jpg`;

      // Try blob fetch for direct local/CORS download, fallback to clean anchor download
      try {
        const res = await fetch(downloadUrl);
        if (res.ok) {
          const blob = await res.blob();
          const objectUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = objectUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
        } else {
          throw new Error('Fallback download');
        }
      } catch {
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }

      // Update download counter on the photo document + emit notification to admin
      await updateDoc(doc(db, 'clientGalleries', codeHash, 'photos', photo.id), {
        downloadCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, downloadCount: p.downloadCount + 1 } : p))
      );

      await emitNotification({
        kind: 'photo_download',
        photoTitle: photo.title,
        detail:
          lang === 'fr'
            ? `${gallery.clientName} a téléchargé la photo « ${photo.title} ».`
            : `${gallery.clientName} downloaded photo "${photo.title}".`,
        consentValue: '',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleGalleryConsent = async (value: PublicConsent) => {
    if (!gallery || !codeHash) return;
    setSavingConsent(true);
    setConsentSavedNotice('');
    try {
      await updateDoc(doc(db, 'clientGalleries', codeHash), {
        publicConsent: value,
        clientFeedback: clampString(feedbackDraft, LIMITS.clientFeedback),
        consentUpdatedAt: serverTimestamp(),
      });
      setGallery((prev) =>
        prev
          ? {
              ...prev,
              publicConsent: value,
              clientFeedback: clampString(feedbackDraft, LIMITS.clientFeedback),
            }
          : null
      );
      await emitNotification({
        kind: 'consent_update',
        photoTitle: lang === 'fr' ? 'Galerie entière' : 'Full gallery',
        detail:
          value === 'yes'
            ? lang === 'fr'
              ? `${gallery.clientName} a répondu OUI à la publication publique de sa galerie.`
              : `${gallery.clientName} answered YES to public gallery display.`
            : lang === 'fr'
              ? `${gallery.clientName} a répondu NON à la publication publique de sa galerie.`
              : `${gallery.clientName} answered NO to public gallery display.`,
        consentValue: value,
      });
      setConsentSavedNotice(
        lang === 'fr' ? 'Votre choix a bien été enregistré.' : 'Your preference has been saved.'
      );
    } catch {
      setConsentSavedNotice(
        lang === 'fr'
          ? 'Impossible d’enregistrer votre choix pour le moment.'
          : 'Unable to save your preference right now.'
      );
    } finally {
      setSavingConsent(false);
    }
  };

  const handlePhotoConsent = async (photo: ClientPhotoItem, value: PublicConsent) => {
    if (!gallery || !codeHash) return;
    try {
      await updateDoc(doc(db, 'clientGalleries', codeHash, 'photos', photo.id), {
        publicConsent: value,
        updatedAt: serverTimestamp(),
      });
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, publicConsent: value } : p)));
      await emitNotification({
        kind: 'consent_update',
        photoTitle: photo.title,
        detail:
          value === 'yes'
            ? lang === 'fr'
              ? `${gallery.clientName} : OUI pour publier « ${photo.title} ».`
              : `${gallery.clientName}: YES to publish "${photo.title}".`
            : lang === 'fr'
              ? `${gallery.clientName} : NON pour publier « ${photo.title} ».`
              : `${gallery.clientName}: NO to publish "${photo.title}".`,
        consentValue: value,
      });
    } catch {
      // Keep UI state untouched on failure
    }
  };

  const handleLock = () => {
    setGallery(null);
    setPhotos([]);
    setCodeHash('');
    setCodeInput('');
    setConsentSavedNotice('');
    setError('');
  };

  if (!settings.clientSpaceEnabled) {
    return (
      <section className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#8EB69B] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-4xl font-semibold text-[#DAF1DE]">
          {lang === 'fr' ? 'Espace client momentanément fermé' : 'Client space temporarily closed'}
        </h1>
        <p className="text-sm text-[#8EB69B]">
          {lang === 'fr'
            ? 'Merci de contacter directement JeanBaptiste Mike Sam pour récupérer vos photos.'
            : 'Please reach out directly to JeanBaptiste Mike Sam to receive your photos.'}
        </p>
      </section>
    );
  }

  if (!gallery) {
    return (
      <section className="max-w-xl mx-auto px-5 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: SHUTTER_EASE }}
        >
          <ViewfinderFrame
            className="p-8 md:p-10 rounded-md bg-[#051F20] border border-[#163832] space-y-6"
            accentClass="border-[#8EB69B]/60"
            onHoverTighten={false}
          >
            <div className="w-12 h-12 rounded-full border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B]">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-4xl md:text-5xl font-bold text-[#DAF1DE]">
                {lang === 'fr' ? 'Espace privé client' : 'Private Client Space'}
              </h1>
              <p className="text-sm text-[#8EB69B] leading-relaxed">
                {lang === 'fr'
                  ? 'Saisissez le code personnel remis par JeanBaptiste Mike Sam pour consulter et télécharger vos photos en toute confidentialité.'
                  : 'Enter the personal code shared by JeanBaptiste Mike Sam to view and download your photos privately.'}
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="client-access-code" className="block text-xs font-medium text-[#DAF1DE]">
                  {lang === 'fr' ? 'Code d’accès' : 'Access code'}
                </label>
                <input
                  id="client-access-code"
                  type="text"
                  required
                  autoComplete="off"
                  maxLength={LIMITS.accessCodeMax}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="MS-XXXX-XXXX"
                  className="w-full min-h-[48px] px-4 bg-[#0A0A0A] border border-[#235347] focus:border-[#8EB69B] rounded text-base font-mono tracking-wider uppercase text-[#DAF1DE] placeholder:text-[#8EB69B]/45 outline-none transition-colors"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-300 leading-relaxed">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={unlocking}
                className="w-full min-h-[46px] px-5 py-3 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium transition-colors cursor-pointer"
              >
                {unlocking
                  ? lang === 'fr'
                    ? 'Vérification...'
                    : 'Verifying...'
                  : lang === 'fr'
                    ? 'Ouvrir ma galerie'
                    : 'Unlock my gallery'}
              </button>
            </form>

            <p className="text-[11px] text-[#8EB69B]/80 flex items-center gap-2 pt-2 border-t border-[#163832]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {lang === 'fr'
                ? 'Accès protégé par code unique : vous seul accédez à votre sélection.'
                : 'Protected by a unique code: only you can access your selection.'}
            </p>
          </ViewfinderFrame>
        </motion.div>
      </section>
    );
  }

  const galleryTitle = lang === 'fr' ? gallery.titleFr : gallery.titleEn;
  const galleryMessage = lang === 'fr' ? gallery.messageFr : gallery.messageEn;

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#163832] pb-8">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.14em] text-[#8EB69B]">
            {lang === 'fr' ? 'Galerie privée' : 'Private gallery'} · {gallery.clientName}
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-bold text-[#DAF1DE]">
            {galleryTitle}
          </h1>
          {galleryMessage && (
            <p className="text-sm md:text-base text-[#DAF1DE]/85 max-w-2xl leading-relaxed">
              {galleryMessage}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLock}
          className="self-start md:self-end min-h-[42px] px-4 py-2 rounded border border-[#235347] text-xs font-medium text-[#DAF1DE] hover:bg-[#0B2B26] inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {lang === 'fr' ? 'Quitter la galerie' : 'Exit gallery'}
        </button>
      </div>

      {/* Oui / Non Public Portfolio Consent Card */}
      <div className="rounded-md border border-[#235347] bg-[#051F20] p-6 md:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
            {lang === 'fr'
              ? 'Autorisez-vous la publication de vos photos dans le portfolio public ?'
              : 'Do you allow your photos to be featured in the public portfolio?'}
          </h2>
          <p className="text-sm text-[#8EB69B] max-w-2xl leading-relaxed">
            {lang === 'fr'
              ? 'Votre vie privée passe avant tout. Vous pouvez donner votre accord global ci-dessous, ou répondre Oui / Non individuellement sous chaque photo.'
              : 'Your privacy comes first. Share your overall choice below, or answer Yes / No individually on each photo.'}
          </p>
        </div>

        <div className="space-y-2 max-w-2xl">
          <label htmlFor="client-feedback" className="block text-xs text-[#8EB69B]">
            {lang === 'fr' ? 'Un mot ou une précision (optionnel)' : 'Optional note or feedback'}
          </label>
          <textarea
            id="client-feedback"
            rows={2}
            maxLength={LIMITS.clientFeedback}
            value={feedbackDraft}
            onChange={(e) => setFeedbackDraft(e.target.value)}
            placeholder={
              lang === 'fr'
                ? 'Ex. Oui pour le portrait, merci de ne pas publier la photo de groupe...'
                : 'E.g. Yes for the portrait, please keep the group photo private...'
            }
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/50 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={savingConsent}
            onClick={() => void handleGalleryConsent('yes')}
            className={`min-h-[44px] px-5 py-2.5 rounded text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              gallery.publicConsent === 'yes'
                ? 'bg-[#8EB69B] text-[#0A0A0A]'
                : 'bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A]'
            }`}
          >
            <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            {lang === 'fr' ? 'Oui, j’accepte' : 'Yes, I agree'}
            {gallery.publicConsent === 'yes' && <Check className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={savingConsent}
            onClick={() => void handleGalleryConsent('no')}
            className={`min-h-[44px] px-5 py-2.5 rounded text-sm font-medium border inline-flex items-center gap-2 transition-colors cursor-pointer ${
              gallery.publicConsent === 'no'
                ? 'border-red-300 bg-red-950/50 text-red-100'
                : 'border-[#235347] bg-[#0A0A0A]/60 text-[#DAF1DE] hover:border-red-300/60'
            }`}
          >
            <ThumbsDown className="w-4 h-4" aria-hidden="true" />
            {lang === 'fr' ? 'Non, garder privé' : 'No, keep private'}
            {gallery.publicConsent === 'no' && <Check className="w-4 h-4" />}
          </button>
          {consentSavedNotice && (
            <span className="text-xs text-[#8EB69B]" role="status">
              {consentSavedNotice}
            </span>
          )}
        </div>
      </div>

      {/* Photos Grid */}
      {photos.length === 0 ? (
        <div className="p-12 rounded-md border border-dashed border-[#235347] text-center text-sm text-[#8EB69B]">
          {lang === 'fr'
            ? 'Aucune photo n’a encore été ajoutée dans cette galerie. Revenez bientôt !'
            : 'No photos have been added to this gallery yet. Please check back soon.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {photos.map((photo) => (
            <article
              key={photo.id}
              className="rounded-md border border-[#163832] bg-[#051F20]/60 overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/5] w-full bg-[#0A0A0A] overflow-hidden">
                <img
                  src={optimizeCloudinaryUrl(photo.imageUrl, 900)}
                  alt={photo.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-medium text-[#DAF1DE] truncate">
                    {photo.title}
                  </h3>
                  <p className="text-xs text-[#8EB69B] tabular-nums">
                    {lang === 'fr'
                      ? `Téléchargée ${photo.downloadCount} fois`
                      : `Downloaded ${photo.downloadCount} times`}
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Individual Oui/Non consent */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#8EB69B]">
                      {lang === 'fr' ? 'Publier ?' : 'Publish?'}
                    </span>
                    <div className="inline-flex rounded border border-[#163832] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => void handlePhotoConsent(photo, 'yes')}
                        className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                          photo.publicConsent === 'yes'
                            ? 'bg-[#8EB69B] text-[#0A0A0A]'
                            : 'bg-[#0A0A0A]/50 text-[#DAF1DE] hover:bg-[#0B2B26]'
                        }`}
                      >
                        {lang === 'fr' ? 'Oui' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePhotoConsent(photo, 'no')}
                        className={`px-3 py-1.5 font-medium border-l border-[#163832] transition-colors cursor-pointer ${
                          photo.publicConsent === 'no'
                            ? 'bg-red-900/70 text-red-100'
                            : 'bg-[#0A0A0A]/50 text-[#DAF1DE] hover:bg-[#0B2B26]'
                        }`}
                      >
                        {lang === 'fr' ? 'Non' : 'No'}
                      </button>
                    </div>
                  </div>

                  {gallery.allowDownload ? (
                    <button
                      type="button"
                      disabled={downloadingId === photo.id}
                      onClick={() => void handleDownloadPhoto(photo)}
                      className="w-full min-h-[42px] px-4 py-2 rounded bg-[#235347] hover:bg-[#8EB69B] text-[#DAF1DE] hover:text-[#0A0A0A] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      {downloadingId === photo.id
                        ? lang === 'fr'
                          ? 'Téléchargement...'
                          : 'Downloading...'
                        : lang === 'fr'
                          ? 'Télécharger'
                          : 'Download'}
                    </button>
                  ) : (
                    <p className="text-xs text-[#8EB69B] text-center py-2 border border-dashed border-[#163832] rounded">
                      {lang === 'fr'
                        ? 'Téléchargement désactivé pour cette galerie'
                        : 'Downloads disabled for this gallery'}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
