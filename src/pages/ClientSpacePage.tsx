import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import {
  Camera,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Unlock,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmojiCommentBox } from '../components/EmojiCommentBox';
import { SHUTTER_EASE } from '../components/PhotoMotion';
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
  ClientLockedPhoto,
  ClientPhotoAdminRecord,
  ClientPhotoUnlock,
  Language,
  PhotoCommentItem,
  PublicConsent,
} from '../types';

interface Props {
  lang: Language;
  settings: AppSettings;
  isAdmin: boolean;
}

export function ClientSpacePage({ lang, settings, isAdmin }: Props) {
  const [photos, setPhotos] = useState<ClientLockedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminPreviewAsClient, setAdminPreviewAsClient] = useState(false);

  // Secret image payloads keyed by photoId (populated via exact SHA-256 code lookup OR admin table)
  const [unlockedMap, setUnlockedMap] = useState<Record<string, ClientPhotoUnlock>>({});
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [unlockErrors, setUnlockErrors] = useState<Record<string, string>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [openCommentsPhotoId, setOpenCommentsPhotoId] = useState<string | null>(null);
  const [photoComments, setPhotoComments] = useState<Record<string, PhotoCommentItem[]>>({});
  const [loadingCommentsFor, setLoadingCommentsFor] = useState<string | null>(null);
  const [submittingCommentFor, setSubmittingCommentFor] = useState<string | null>(null);
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});

  const effectiveAdminBypass = isAdmin && !adminPreviewAsClient;

  const loadClientPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const publicQuery = isAdmin
        ? query(collection(db, 'clientPhotos'), limit(100))
        : query(collection(db, 'clientPhotos'), where('active', '==', true), limit(100));

      const publicSnap = await getDocs(publicQuery);
      const list = publicSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ClientLockedPhoto, 'id'>) }))
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      setPhotos(list);

      if (effectiveAdminBypass) {
        const adminSnap = await getDocs(query(collection(db, 'clientPhotoAdmin'), limit(100)));
        const adminUnlocks: Record<string, ClientPhotoUnlock> = {};
        for (const d of adminSnap.docs) {
          const data = d.data() as Omit<ClientPhotoAdminRecord, 'id'>;
          adminUnlocks[d.id] = {
            photoId: d.id,
            title: data.title,
            clientName: data.clientName,
            fileName: data.fileName,
            imageUrl: data.imageUrl,
            publicId: data.publicId,
            active: data.active,
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        }
        setUnlockedMap(adminUnlocks);
      } else {
        setUnlockedMap({});
      }
    } catch {
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, effectiveAdminBypass]);

  useEffect(() => {
    void loadClientPhotos();
  }, [loadClientPhotos]);

  const emitNotification = async (payload: {
    kind: 'photo_download' | 'consent_update' | 'photo_comment';
    photo: ClientLockedPhoto;
    detail: string;
    consentValue: '' | PublicConsent;
  }) => {
    if (isAdmin) return;
    try {
      await setDoc(doc(collection(db, 'notifications')), {
        kind: payload.kind,
        galleryId: payload.photo.id,
        clientName: clampString(payload.photo.clientName || 'Client', LIMITS.clientName),
        photoTitle: clampString(payload.photo.title, LIMITS.photoTitle),
        detail: clampString(payload.detail, LIMITS.notifDetail),
        consentValue: payload.consentValue,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
  };

  const handleUnlockPhoto = async (e: FormEvent, photo: ClientLockedPhoto) => {
    e.preventDefault();
    const normalized = normalizeAccessCode(codeInputs[photo.id] || '');
    if (normalized.length < LIMITS.accessCodeMin || normalized.length > LIMITS.accessCodeMax) {
      setUnlockErrors((prev) => ({
        ...prev,
        [photo.id]:
          lang === 'fr'
            ? 'Entrez le code complet fourni par JeanBaptiste Mike Sam.'
            : 'Enter the complete code provided by JeanBaptiste Mike Sam.',
      }));
      return;
    }

    setUnlockingId(photo.id);
    setUnlockErrors((prev) => ({ ...prev, [photo.id]: '' }));
    try {
      const codeHash = await sha256Hex(`${photo.id}:${normalized}`);
      const snap = await getDoc(doc(db, 'clientPhotoUnlocks', codeHash));
      if (!snap.exists()) {
        setUnlockErrors((prev) => ({
          ...prev,
          [photo.id]:
            lang === 'fr'
              ? 'Code incorrect pour cette photo.'
              : 'Incorrect code for this photo.',
        }));
        return;
      }
      const data = snap.data() as ClientPhotoUnlock;
      if (!data.active && !isAdmin) {
        setUnlockErrors((prev) => ({
          ...prev,
          [photo.id]:
            lang === 'fr'
              ? 'Cette photo est temporairement indisponible.'
              : 'This photo is currently unavailable.',
        }));
        return;
      }
      setUnlockedMap((prev) => ({ ...prev, [photo.id]: data }));
    } catch {
      setUnlockErrors((prev) => ({
        ...prev,
        [photo.id]:
          lang === 'fr'
            ? 'Vérification impossible pour le moment.'
            : 'Unable to verify code right now.',
      }));
    } finally {
      setUnlockingId(null);
    }
  };

  const handleDownloadPhoto = async (photo: ClientLockedPhoto) => {
    const unlocked = unlockedMap[photo.id];
    if (!unlocked || !photo.allowDownload || !isSafeAssetUrl(unlocked.imageUrl)) return;
    setDownloadingId(photo.id);
    try {
      const downloadUrl = getDownloadableUrl(unlocked.imageUrl);
      const fileName = unlocked.fileName || `${photo.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.jpg`;

      try {
        const res = await fetch(downloadUrl);
        if (!res.ok) throw new Error('fallback');
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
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

      await updateDoc(doc(db, 'clientPhotos', photo.id), {
        downloadCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, downloadCount: p.downloadCount + 1 } : p))
      );

      await emitNotification({
        kind: 'photo_download',
        photo,
        detail:
          lang === 'fr'
            ? `${photo.clientName || 'Un client'} a téléchargé « ${photo.title} ».`
            : `${photo.clientName || 'A client'} downloaded "${photo.title}".`,
        consentValue: '',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePhotoConsent = async (photo: ClientLockedPhoto, value: PublicConsent) => {
    try {
      await updateDoc(doc(db, 'clientPhotos', photo.id), {
        publicConsent: value,
        updatedAt: serverTimestamp(),
      });
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, publicConsent: value } : p)));
      await emitNotification({
        kind: 'consent_update',
        photo,
        detail:
          value === 'yes'
            ? lang === 'fr'
              ? `${photo.clientName || 'Un client'} : OUI pour publier « ${photo.title} ».`
              : `${photo.clientName || 'A client'}: YES to publish "${photo.title}".`
            : lang === 'fr'
              ? `${photo.clientName || 'Un client'} : NON pour publier « ${photo.title} ».`
              : `${photo.clientName || 'A client'}: NO to publish "${photo.title}".`,
        consentValue: value,
      });
    } catch {
      // Keep UI state untouched on failure
    }
  };

  const loadPhotoComments = async (photoId: string) => {
    setLoadingCommentsFor(photoId);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'clientPhotos', photoId, 'comments'),
          orderBy('createdAt', 'asc'),
          limit(50)
        )
      );
      setPhotoComments((prev) => ({
        ...prev,
        [photoId]: snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PhotoCommentItem, 'id'>),
        })),
      }));
    } catch {
      setPhotoComments((prev) => ({ ...prev, [photoId]: [] }));
    } finally {
      setLoadingCommentsFor(null);
    }
  };

  const handleToggleComments = (photoId: string) => {
    if (openCommentsPhotoId === photoId) {
      setOpenCommentsPhotoId(null);
      return;
    }
    setOpenCommentsPhotoId(photoId);
    void loadPhotoComments(photoId);
  };

  const handleSubmitPhotoComment = async (
    photo: ClientLockedPhoto,
    payload: { authorName: string; rating: number; comment: string }
  ): Promise<boolean> => {
    setSubmittingCommentFor(photo.id);
    setCommentErrors((prev) => ({ ...prev, [photo.id]: '' }));
    try {
      const cleanName = clampString(payload.authorName, LIMITS.reviewAuthorMax);
      const cleanComment = clampString(payload.comment, LIMITS.photoCommentMax);
      const cleanRating = Math.max(0, Math.min(5, Math.round(payload.rating)));
      await setDoc(doc(collection(db, 'clientPhotos', photo.id, 'comments')), {
        photoId: photo.id,
        authorName: cleanName,
        rating: cleanRating,
        comment: cleanComment,
        createdAt: serverTimestamp(),
      });
      await emitNotification({
        kind: 'photo_comment',
        photo,
        detail: clampString(
          `${cleanName}${cleanRating > 0 ? ` (${cleanRating}/5★)` : ''} · « ${photo.title} » : ${cleanComment}`,
          LIMITS.notifDetail
        ),
        consentValue: '',
      });
      await loadPhotoComments(photo.id);
      return true;
    } catch {
      setCommentErrors((prev) => ({
        ...prev,
        [photo.id]:
          lang === 'fr'
            ? 'Impossible d’enregistrer ce commentaire.'
            : 'Unable to save this comment.',
      }));
      return false;
    } finally {
      setSubmittingCommentFor(null);
    }
  };

  const handleDeletePhotoComment = async (photoId: string, commentId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'clientPhotos', photoId, 'comments', commentId));
      setPhotoComments((prev) => ({
        ...prev,
        [photoId]: (prev[photoId] || []).filter((c) => c.id !== commentId),
      }));
    } catch {
      // Ignore
    }
  };

  if (!settings.clientSpaceEnabled && !isAdmin) {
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

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.14em] text-[#8EB69B]">
            {lang === 'fr' ? 'Livraison sécurisée par photo' : 'Secure per-photo delivery'}
          </p>
          <h1 className="font-display text-5xl md:text-6xl font-bold text-[#DAF1DE]">
            {lang === 'fr' ? 'Espace client' : 'Client Space'}
          </h1>
          <p className="text-sm md:text-base text-[#8EB69B] max-w-2xl leading-relaxed">
            {lang === 'fr'
              ? 'Aucun mot de passe n’est requis pour entrer ici. Choisissez votre photo ci-dessous puis saisissez le code remis par JeanBaptiste Mike Sam pour l’ouvrir, la télécharger, la noter et laisser vos commentaires.'
              : 'No password is needed to browse this page. Find your photo below and enter the code given by JeanBaptiste Mike Sam to unlock, download, rate, and comment on it.'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-2.5 py-1.5 rounded bg-[#235347] text-[#DAF1DE] text-xs inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {adminPreviewAsClient
                ? lang === 'fr'
                  ? 'Aperçu client'
                  : 'Client preview'
                : lang === 'fr'
                  ? 'Admin (tout déverrouillé)'
                  : 'Admin (all unlocked)'}
            </span>
            <button
              type="button"
              onClick={() => setAdminPreviewAsClient((v) => !v)}
              className="min-h-[36px] px-3 rounded border border-[#235347] bg-[#051F20] hover:border-[#8EB69B] text-xs text-[#DAF1DE] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {adminPreviewAsClient ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  {lang === 'fr' ? 'Voir sans code' : 'View unlocked'}
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  {lang === 'fr' ? 'Tester vue client' : 'Test client view'}
                </>
              )}
            </button>
          </div>
        )}
      </motion.div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#8EB69B]">
          {lang === 'fr' ? 'Chargement des photos...' : 'Loading photos...'}
        </div>
      ) : photos.length === 0 ? (
        <div className="p-12 md:p-16 rounded-md border border-dashed border-[#235347] bg-[#051F20]/40 text-center space-y-3">
          <Camera className="w-7 h-7 text-[#8EB69B]/70 mx-auto" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
            {lang === 'fr'
              ? 'Aucune photo en attente de livraison'
              : 'No photos available for delivery yet'}
          </h2>
          <p className="text-sm text-[#8EB69B] max-w-md mx-auto">
            {isAdmin
              ? lang === 'fr'
                ? 'Ajoutez des photos et leur code personnel dans Administration → Espace client.'
                : 'Add photos and their personal code in Admin → Client Space.'
              : lang === 'fr'
                ? 'Votre photographe ajoutera bientôt votre sélection ici avec votre code d’ouverture.'
                : 'Your photographer will post your selection here soon along with your unlock code.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {photos.map((photo) => {
            const unlocked = unlockedMap[photo.id];
            const isUnlocked = Boolean(unlocked);

            return (
              <motion.article
                key={photo.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: SHUTTER_EASE }}
                className="rounded-md border border-[#163832] bg-[#051F20]/70 overflow-hidden flex flex-col"
              >
                {/* Visual preview: protected lock screen until correct code is entered */}
                <div className="aspect-[4/5] w-full bg-[#0A0A0A] relative overflow-hidden">
                  {isUnlocked && unlocked ? (
                    <>
                      <img
                        src={optimizeCloudinaryUrl(unlocked.imageUrl, 900)}
                        alt={photo.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#0A0A0A]/80 border border-[#8EB69B]/50 text-[#DAF1DE] text-[10px] font-medium inline-flex items-center gap-1">
                        <Unlock className="w-3 h-3 text-[#8EB69B]" aria-hidden="true" />
                        {lang === 'fr' ? 'Déverrouillée' : 'Unlocked'}
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full slot-grid-bg flex flex-col items-center justify-center p-6 text-center gap-4">
                      <div className="w-14 h-14 rounded-full border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B]">
                        <Lock className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-display text-2xl font-semibold text-[#DAF1DE]">
                          {photo.title}
                        </p>
                        {photo.clientName && (
                          <p className="text-xs text-[#8EB69B]">{photo.clientName}</p>
                        )}
                      </div>
                      <p className="text-xs text-[#8EB69B]/85 max-w-[220px] leading-relaxed">
                        {lang === 'fr'
                          ? 'Photo protégée. Saisissez son code personnel ci-dessous pour l’ouvrir et la télécharger.'
                          : 'Protected photo. Enter its personal code below to open and download it.'}
                      </p>
                    </div>
                  )}
                  {isAdmin && !photo.active && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-amber-950/80 border border-amber-400/50 text-amber-200 text-[10px]">
                      {lang === 'fr' ? 'Masquée au public' : 'Hidden from public'}
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-medium text-[#DAF1DE] truncate">
                      {photo.title}
                    </h2>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8EB69B]">
                      <span className="truncate">{photo.clientName || (lang === 'fr' ? 'Client' : 'Client')}</span>
                      <span className="tabular-nums shrink-0">
                        {photo.downloadCount} {lang === 'fr' ? 'téléch.' : 'dl'}
                      </span>
                    </div>
                  </div>

                  {!isUnlocked ? (
                    <form
                      onSubmit={(e) => void handleUnlockPhoto(e, photo)}
                      className="space-y-2.5 pt-2 border-t border-[#163832]"
                    >
                      <label
                        htmlFor={`code-${photo.id}`}
                        className="text-xs text-[#8EB69B] flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                        {lang === 'fr' ? 'Code de la photo' : 'Photo access code'}
                      </label>
                      <input
                        id={`code-${photo.id}`}
                        type="password"
                        required
                        autoComplete="off"
                        maxLength={LIMITS.accessCodeMax}
                        value={codeInputs[photo.id] || ''}
                        onChange={(e) =>
                          setCodeInputs((prev) => ({ ...prev, [photo.id]: e.target.value }))
                        }
                        placeholder="••••••"
                        className="w-full min-h-[42px] px-3 bg-[#0A0A0A] border border-[#235347] focus:border-[#8EB69B] rounded text-sm font-mono tracking-widest text-[#DAF1DE] placeholder:text-[#8EB69B]/40 outline-none"
                      />
                      {unlockErrors[photo.id] && (
                        <p role="alert" className="text-[11px] text-red-300">
                          {unlockErrors[photo.id]}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={unlockingId === photo.id}
                        className="w-full min-h-[42px] px-4 py-2 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Unlock className="w-4 h-4" aria-hidden="true" />
                        {unlockingId === photo.id
                          ? lang === 'fr'
                            ? 'Vérification...'
                            : 'Checking...'
                          : lang === 'fr'
                            ? 'Ouvrir & télécharger'
                            : 'Unlock & download'}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-[#163832]">
                      {/* Download button (unlocked!) */}
                      {photo.allowDownload ? (
                        <button
                          type="button"
                          disabled={downloadingId === photo.id}
                          onClick={() => void handleDownloadPhoto(photo)}
                          className="w-full min-h-[44px] px-4 py-2.5 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
                            ? 'Téléchargement désactivé pour cette photo'
                            : 'Download disabled for this photo'}
                        </p>
                      )}

                      {/* Oui / Non publication consent */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#8EB69B]">
                          {lang === 'fr' ? 'Publier au portfolio ?' : 'Publish publicly?'}
                        </span>
                        <div className="inline-flex rounded border border-[#163832] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => void handlePhotoConsent(photo, 'yes')}
                            className={`px-2.5 py-1.5 font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              photo.publicConsent === 'yes'
                                ? 'bg-[#8EB69B] text-[#0A0A0A]'
                                : 'bg-[#0A0A0A]/50 text-[#DAF1DE] hover:bg-[#0B2B26]'
                            }`}
                          >
                            <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                            {lang === 'fr' ? 'Oui' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePhotoConsent(photo, 'no')}
                            className={`px-2.5 py-1.5 font-medium border-l border-[#163832] inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              photo.publicConsent === 'no'
                                ? 'bg-red-900/70 text-red-100'
                                : 'bg-[#0A0A0A]/50 text-[#DAF1DE] hover:bg-[#0B2B26]'
                            }`}
                          >
                            <ThumbsDown className="w-3 h-3" aria-hidden="true" />
                            {lang === 'fr' ? 'Non' : 'No'}
                          </button>
                        </div>
                      </div>

                      {/* Collapsible star rating & emoji comments */}
                      <button
                        type="button"
                        onClick={() => handleToggleComments(photo.id)}
                        className={`w-full min-h-[38px] px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          openCommentsPhotoId === photo.id
                            ? 'border-[#8EB69B] bg-[#0B2B26] text-[#DAF1DE]'
                            : 'border-[#163832] bg-[#0A0A0A]/50 text-[#8EB69B] hover:border-[#235347] hover:text-[#DAF1DE]'
                        }`}
                      >
                        <MessageSquareHeart className="w-3.5 h-3.5" aria-hidden="true" />
                        {lang === 'fr' ? 'Commenter & noter' : 'Rate & comment'}
                        {(photoComments[photo.id]?.length || 0) > 0 && (
                          <span className="tabular-nums">({photoComments[photo.id].length})</span>
                        )}
                      </button>

                      {openCommentsPhotoId === photo.id && (
                        <div className="pt-3 border-t border-[#163832]">
                          <EmojiCommentBox
                            lang={lang}
                            comments={photoComments[photo.id] || []}
                            loading={loadingCommentsFor === photo.id}
                            submitting={submittingCommentFor === photo.id}
                            defaultAuthorName={isAdmin ? '' : photo.clientName}
                            compact
                            error={commentErrors[photo.id] || ''}
                            onSubmit={(payload) => handleSubmitPhotoComment(photo, payload)}
                            onDelete={
                              isAdmin
                                ? (commentId) => handleDeletePhotoComment(photo.id, commentId)
                                : undefined
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
