import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { destroyCloudinaryAsset, uploadSignedToCloudinary } from '../../lib/cloudinary';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  ACCESS_CODE_REGEX,
  clampString,
  generateAccessCode,
  isSafeAssetUrl,
  LIMITS,
  normalizeAccessCode,
  optimizeCloudinaryUrl,
  sha256Hex,
} from '../../lib/validation';
import type {
  AppSettings,
  ClientGallery,
  ClientGalleryAdminMeta,
  ClientPhotoItem,
  Language,
  PhotoCategory,
  PublicConsent,
} from '../../types';

interface Props {
  lang: Language;
  galleries: ClientGalleryAdminMeta[];
  settings: AppSettings;
  cloudinaryConfigured: boolean;
  onRefresh: () => Promise<void>;
}

function ConsentBadge({ value, lang }: { value: PublicConsent; lang: Language }) {
  if (value === 'yes') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#235347] text-[#DAF1DE]">
        {lang === 'fr' ? 'Autorisé (Oui)' : 'Approved (Yes)'}
      </span>
    );
  }
  if (value === 'no') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/60 text-red-200 border border-red-400/30">
        {lang === 'fr' ? 'Refusé (Non)' : 'Declined (No)'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#0A0A0A] text-[#8EB69B] border border-[#163832]">
      {lang === 'fr' ? 'En attente' : 'Pending'}
    </span>
  );
}

export function AdminClientSpaceTab({
  lang,
  galleries,
  settings,
  cloudinaryConfigured,
  onRefresh,
}: Props) {
  const [clientName, setClientName] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [messageFr, setMessageFr] = useState('');
  const [messageEn, setMessageEn] = useState('');
  const [accessCode, setAccessCode] = useState(() => generateAccessCode());
  const [allowDownload, setAllowDownload] = useState(settings.defaultAllowDownload);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedMeta, setSelectedMeta] = useState<ClientGalleryAdminMeta | null>(null);
  const [selectedGallery, setSelectedGallery] = useState<ClientGallery | null>(null);
  const [selectedPhotos, setSelectedPhotos] = useState<ClientPhotoItem[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);

  const [newCodeDraft, setNewCodeDraft] = useState('');
  const [rotatingCode, setRotatingCode] = useState(false);

  const [photoTitle, setPhotoTitle] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoPublicId, setPhotoPublicId] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [addingPhoto, setAddingPhoto] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const openGallery = async (meta: ClientGalleryAdminMeta) => {
    setLoadingGallery(true);
    setNotice('');
    try {
      const [galSnap, photosSnap] = await Promise.all([
        getDoc(doc(db, 'clientGalleries', meta.codeHash)),
        getDocs(query(collection(db, 'clientGalleries', meta.codeHash, 'photos'), orderBy('sortOrder', 'asc'))),
      ]);
      setSelectedMeta(meta);
      setSelectedGallery(galSnap.exists() ? (galSnap.data() as ClientGallery) : null);
      setSelectedPhotos(
        photosSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientPhotoItem, 'id'>) }))
      );
      setNewCodeDraft(meta.accessCode);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `clientGalleries/${meta.codeHash}`);
    } finally {
      setLoadingGallery(false);
    }
  };

  const handleCopyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore
    }
  };

  const handleCreateGallery = async (e: FormEvent) => {
    e.preventDefault();
    setNotice('');
    const normalized = normalizeAccessCode(accessCode);
    if (!ACCESS_CODE_REGEX.test(normalized)) {
      setNotice(
        lang === 'fr'
          ? 'Le code doit contenir 6 à 32 caractères (lettres, chiffres, tirets).'
          : 'Code must be 6–32 characters (letters, numbers, hyphens).'
      );
      return;
    }

    setCreating(true);
    try {
      const codeHash = await sha256Hex(normalized);
      const existingCheck = await getDoc(doc(db, 'clientGalleries', codeHash));
      if (existingCheck.exists()) {
        setNotice(
          lang === 'fr'
            ? 'Ce code est déjà utilisé par une autre galerie. Choisissez-en un autre.'
            : 'This code is already used by another gallery. Pick another one.'
        );
        return;
      }

      const galleryRef = doc(collection(db, 'clientGalleryCodes'));
      const galleryId = galleryRef.id;
      const safeName = clampString(clientName, LIMITS.clientName);
      const safeTitleFr = clampString(titleFr || safeName, LIMITS.galleryTitle);
      const safeTitleEn = clampString(titleEn || safeTitleFr, LIMITS.galleryTitle);

      const batch = writeBatch(db);
      batch.set(doc(db, 'clientGalleries', codeHash), {
        galleryId,
        clientName: safeName,
        titleFr: safeTitleFr,
        titleEn: safeTitleEn,
        messageFr: clampString(messageFr, LIMITS.galleryMessage),
        messageEn: clampString(messageEn, LIMITS.galleryMessage),
        active: true,
        allowDownload,
        publicConsent: 'pending',
        clientFeedback: '',
        consentUpdatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(galleryRef, {
        codeHash,
        accessCode: normalized,
        clientName: safeName,
        titleFr: safeTitleFr,
        titleEn: safeTitleEn,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setClientName('');
      setTitleFr('');
      setTitleEn('');
      setMessageFr('');
      setMessageEn('');
      setAccessCode(generateAccessCode());
      setNotice(
        lang === 'fr'
          ? `Galerie créée ! Code d’accès : ${normalized}`
          : `Gallery created! Access code: ${normalized}`
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'clientGalleries');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleGalleryFlag = async (field: 'active' | 'allowDownload') => {
    if (!selectedMeta || !selectedGallery) return;
    const nextVal = !selectedGallery[field];
    try {
      await updateDoc(doc(db, 'clientGalleries', selectedMeta.codeHash), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      if (field === 'active') {
        await updateDoc(doc(db, 'clientGalleryCodes', selectedMeta.id), {
          active: nextVal,
          updatedAt: serverTimestamp(),
        });
        setSelectedMeta({ ...selectedMeta, active: nextVal });
      }
      setSelectedGallery({ ...selectedGallery, [field]: nextVal });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `clientGalleries/${selectedMeta.codeHash}`);
    }
  };

  const handleRotateAccessCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMeta || !selectedGallery) return;
    const normalized = normalizeAccessCode(newCodeDraft);
    if (!ACCESS_CODE_REGEX.test(normalized)) {
      setNotice(
        lang === 'fr'
          ? 'Code invalide (6 à 32 caractères : lettres, chiffres, tirets).'
          : 'Invalid code (6–32 chars: letters, numbers, hyphens).'
      );
      return;
    }
    if (normalized === selectedMeta.accessCode) return;

    setRotatingCode(true);
    setNotice('');
    try {
      const oldHash = selectedMeta.codeHash;
      const newHash = await sha256Hex(normalized);
      const conflict = await getDoc(doc(db, 'clientGalleries', newHash));
      if (conflict.exists()) {
        setNotice(
          lang === 'fr'
            ? 'Ce nouveau code est déjà attribué à une autre galerie.'
            : 'That new code is already assigned to another gallery.'
        );
        return;
      }

      const batch = writeBatch(db);
      // Create new gallery doc keeping all metadata & consent
      batch.set(doc(db, 'clientGalleries', newHash), {
        galleryId: selectedGallery.galleryId,
        clientName: selectedGallery.clientName,
        titleFr: selectedGallery.titleFr,
        titleEn: selectedGallery.titleEn,
        messageFr: selectedGallery.messageFr,
        messageEn: selectedGallery.messageEn,
        active: selectedGallery.active,
        allowDownload: selectedGallery.allowDownload,
        publicConsent: selectedGallery.publicConsent,
        clientFeedback: selectedGallery.clientFeedback,
        consentUpdatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // Copy all photos under new hash
      for (const p of selectedPhotos) {
        batch.set(doc(db, 'clientGalleries', newHash, 'photos', p.id), {
          title: p.title,
          fileName: p.fileName,
          imageUrl: p.imageUrl,
          publicId: p.publicId,
          downloadCount: p.downloadCount,
          publicConsent: p.publicConsent,
          sortOrder: p.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.delete(doc(db, 'clientGalleries', oldHash, 'photos', p.id));
      }
      // Update admin metadata mapping
      batch.update(doc(db, 'clientGalleryCodes', selectedMeta.id), {
        codeHash: newHash,
        accessCode: normalized,
        updatedAt: serverTimestamp(),
      });
      // Remove old gallery doc so the old code immediately stops working
      batch.delete(doc(db, 'clientGalleries', oldHash));
      await batch.commit();

      const updatedMeta = { ...selectedMeta, codeHash: newHash, accessCode: normalized };
      setSelectedMeta(updatedMeta);
      setNotice(
        lang === 'fr'
          ? `Nouveau code actif : ${normalized} (l’ancien code est désactivé).`
          : `New active code: ${normalized} (old code revoked).`
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'clientGalleries');
    } finally {
      setRotatingCode(false);
    }
  };

  const handleDeleteGallery = async (meta: ClientGalleryAdminMeta) => {
    try {
      const photosSnap = await getDocs(collection(db, 'clientGalleries', meta.codeHash, 'photos'));
      const batch = writeBatch(db);
      for (const d of photosSnap.docs) {
        batch.delete(d.ref);
      }
      batch.delete(doc(db, 'clientGalleries', meta.codeHash));
      batch.delete(doc(db, 'clientGalleryCodes', meta.id));
      await batch.commit();

      if (selectedMeta?.id === meta.id) {
        setSelectedMeta(null);
        setSelectedGallery(null);
        setSelectedPhotos([]);
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clientGalleries/${meta.codeHash}`);
    }
  };

  const handleUploadClientPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setNotice('');
    try {
      const res = await uploadSignedToCloudinary(file, 'portfolio', 'image');
      setPhotoUrl(res.secureUrl);
      setPhotoPublicId(res.publicId);
      setPhotoFileName(clampString(file.name, LIMITS.fileName));
      if (!photoTitle) {
        setPhotoTitle(clampString(file.name.replace(/\.[^.]+$/, ''), LIMITS.photoTitle));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleAddPhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMeta) return;
    if (!isSafeAssetUrl(photoUrl)) {
      setNotice(
        lang === 'fr'
          ? 'URL invalide (utilisez https://... ou /assets/...).'
          : 'Invalid URL (use https://... or /assets/...).'
      );
      return;
    }
    setAddingPhoto(true);
    setNotice('');
    try {
      const photoRef = doc(collection(db, 'clientGalleries', selectedMeta.codeHash, 'photos'));
      const title = clampString(photoTitle || 'Photo', LIMITS.photoTitle);
      const fileName = clampString(
        photoFileName || `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.jpg`,
        LIMITS.fileName
      );
      const payload = {
        title,
        fileName,
        imageUrl: clampString(photoUrl, LIMITS.photoUrl),
        publicId: clampString(photoPublicId, LIMITS.publicId),
        downloadCount: 0,
        publicConsent: 'pending' as PublicConsent,
        sortOrder: selectedPhotos.length + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(photoRef, payload);
      setPhotoTitle('');
      setPhotoUrl('');
      setPhotoFileName('');
      setPhotoPublicId('');
      await openGallery(selectedMeta);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `clientGalleries/${selectedMeta.codeHash}/photos`);
    } finally {
      setAddingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photo: ClientPhotoItem) => {
    if (!selectedMeta) return;
    try {
      if (photo.publicId && cloudinaryConfigured) {
        await destroyCloudinaryAsset(photo.publicId, 'image').catch(() => undefined);
      }
      await deleteDoc(doc(db, 'clientGalleries', selectedMeta.codeHash, 'photos', photo.id));
      await openGallery(selectedMeta);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clientGalleries/${selectedMeta.codeHash}/photos/${photo.id}`);
    }
  };

  const handlePublishToPortfolio = async (photo: ClientPhotoItem) => {
    if (photo.publicConsent !== 'yes') return;
    setPublishingId(photo.id);
    try {
      const newRef = doc(collection(db, 'photos'));
      await setDoc(newRef, {
        titleFr: clampString(photo.title, LIMITS.photoTitle),
        titleEn: clampString(photo.title, LIMITS.photoTitle),
        category: 'editorial' as PhotoCategory,
        descriptionFr: '',
        descriptionEn: '',
        locationFr: '',
        locationEn: '',
        year: String(new Date().getFullYear()),
        imageUrl: clampString(photo.imageUrl, LIMITS.photoUrl),
        publicId: clampString(photo.publicId, LIMITS.publicId),
        width: 0,
        height: 0,
        cameraMeta: '',
        featured: false,
        sortOrder: 99,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNotice(
        lang === 'fr'
          ? `« ${photo.title} » a été ajoutée au portfolio public.`
          : `"${photo.title}" has been added to the public portfolio.`
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'photos');
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {notice && (
        <div role="status" className="p-4 rounded border border-[#235347] bg-[#051F20] text-xs text-[#DAF1DE]">
          {notice}
        </div>
      )}

      {/* Create Gallery Form */}
      <form
        onSubmit={handleCreateGallery}
        className="p-6 rounded-md bg-[#051F20] border border-[#163832] space-y-4"
      >
        <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#8EB69B]" aria-hidden="true" />
          {lang === 'fr' ? 'Créer une galerie client privée' : 'Create a private client gallery'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            required
            maxLength={LIMITS.clientName}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={lang === 'fr' ? 'Nom du client *' : 'Client name *'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.galleryTitle}
            value={titleFr}
            onChange={(e) => setTitleFr(e.target.value)}
            placeholder={lang === 'fr' ? 'Titre (FR) — ex. Mariage Marie & Paul *' : 'Title (FR) *'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.galleryTitle}
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder={lang === 'fr' ? 'Titre (EN, optionnel)' : 'Title (EN, optional)'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            maxLength={LIMITS.galleryMessage}
            value={messageFr}
            onChange={(e) => setMessageFr(e.target.value)}
            placeholder={lang === 'fr' ? 'Message personnel au client (FR)' : 'Personal note (FR)'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.galleryMessage}
            value={messageEn}
            onChange={(e) => setMessageEn(e.target.value)}
            placeholder={lang === 'fr' ? 'Message personnel (EN, optionnel)' : 'Personal note (EN)'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1 flex-1 min-w-[220px]">
            <label htmlFor="new-gallery-code" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Code d’accès attribué' : 'Assigned access code'}
            </label>
            <div className="flex gap-2">
              <input
                id="new-gallery-code"
                type="text"
                required
                maxLength={LIMITS.accessCodeMax}
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                className="flex-1 min-h-[42px] px-3 bg-[#0A0A0A] border border-[#235347] rounded text-sm font-mono tracking-wider text-[#DAF1DE]"
              />
              <button
                type="button"
                onClick={() => setAccessCode(generateAccessCode())}
                title={lang === 'fr' ? 'Générer un nouveau code' : 'Generate new code'}
                className="min-h-[42px] px-3 rounded border border-[#163832] bg-[#0B2B26] text-[#8EB69B] hover:text-[#DAF1DE] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#DAF1DE] min-h-[42px] cursor-pointer">
            <input
              type="checkbox"
              checked={allowDownload}
              onChange={(e) => setAllowDownload(e.target.checked)}
              className="accent-[#8EB69B]"
            />
            {lang === 'fr' ? 'Autoriser le téléchargement' : 'Allow downloads'}
          </label>

          <button
            type="submit"
            disabled={creating}
            className="min-h-[42px] px-5 py-2 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium cursor-pointer"
          >
            {creating
              ? lang === 'fr'
                ? 'Création...'
                : 'Creating...'
              : lang === 'fr'
                ? 'Créer la galerie'
                : 'Create gallery'}
          </button>
        </div>
      </form>

      {/* Gallery list + detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-xs uppercase tracking-wider text-[#8EB69B]">
            {lang === 'fr' ? `Galeries créées (${galleries.length})` : `Galleries (${galleries.length})`}
          </h3>
          {galleries.length === 0 ? (
            <p className="p-6 rounded border border-dashed border-[#163832] text-xs text-[#8EB69B]">
              {lang === 'fr'
                ? 'Aucune galerie privée créée pour le moment.'
                : 'No private galleries created yet.'}
            </p>
          ) : (
            galleries.map((g) => {
              const selected = selectedMeta?.id === g.id;
              return (
                <div
                  key={g.id}
                  className={`p-4 rounded-md border space-y-3 transition-colors ${
                    selected
                      ? 'border-[#8EB69B] bg-[#0B2B26]'
                      : 'border-[#163832] bg-[#051F20] hover:border-[#235347]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void openGallery(g)}
                    className="w-full text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-xl font-semibold text-[#DAF1DE] truncate">
                        {g.clientName}
                      </p>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded ${
                          g.active ? 'bg-[#235347] text-[#DAF1DE]' : 'bg-[#0A0A0A] text-[#8EB69B]'
                        }`}
                      >
                        {g.active ? (lang === 'fr' ? 'Actif' : 'Active') : (lang === 'fr' ? 'Inactif' : 'Disabled')}
                      </span>
                    </div>
                    <p className="text-xs text-[#8EB69B] truncate">
                      {lang === 'fr' ? g.titleFr : g.titleEn}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#163832]">
                    <span className="font-mono text-xs text-[#DAF1DE] tracking-wider">
                      {g.accessCode}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(g.accessCode, g.id)}
                        className="px-2.5 py-1 rounded border border-[#235347] text-[11px] text-[#DAF1DE] hover:bg-[#163832] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === g.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedId === g.id ? (lang === 'fr' ? 'Copié' : 'Copied') : (lang === 'fr' ? 'Copier' : 'Copy')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteGallery(g)}
                        aria-label={lang === 'fr' ? 'Supprimer la galerie' : 'Delete gallery'}
                        className="p-1.5 rounded text-red-300/80 hover:text-red-200 hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Gallery Manager */}
        <div className="lg:col-span-7">
          {loadingGallery ? (
            <div className="p-8 rounded-md bg-[#051F20] border border-[#163832] text-sm text-[#8EB69B]">
              {lang === 'fr' ? 'Chargement de la galerie...' : 'Loading gallery...'}
            </div>
          ) : !selectedMeta || !selectedGallery ? (
            <div className="p-8 rounded-md bg-[#051F20]/50 border border-dashed border-[#163832] text-sm text-[#8EB69B]">
              {lang === 'fr'
                ? 'Sélectionnez une galerie à gauche pour gérer son code, ses paramètres, ses photos et l’accord de publication du client.'
                : 'Select a gallery on the left to manage its code, settings, photos, and client publication consent.'}
            </div>
          ) : (
            <div className="p-6 rounded-md bg-[#051F20] border border-[#163832] space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#163832] pb-4">
                <div className="space-y-1">
                  <h3 className="font-display text-3xl font-semibold text-[#DAF1DE]">
                    {selectedGallery.clientName}
                  </h3>
                  <p className="text-xs text-[#8EB69B]">
                    {lang === 'fr' ? selectedGallery.titleFr : selectedGallery.titleEn}
                  </p>
                </div>
                <ConsentBadge value={selectedGallery.publicConsent} lang={lang} />
              </div>

              {selectedGallery.clientFeedback && (
                <p className="p-3 rounded bg-[#0A0A0A]/70 border border-[#163832] text-xs text-[#DAF1DE]/85">
                  <strong className="text-[#8EB69B] mr-1">
                    {lang === 'fr' ? 'Remarque client :' : 'Client note:'}
                  </strong>
                  {selectedGallery.clientFeedback}
                </p>
              )}

              {/* Settings & Code Rotation */}
              <div className="space-y-4 border-b border-[#163832] pb-5">
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#DAF1DE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedGallery.active}
                      onChange={() => void handleToggleGalleryFlag('active')}
                      className="accent-[#8EB69B]"
                    />
                    {lang === 'fr' ? 'Accès galerie activé' : 'Gallery access active'}
                  </label>
                  <label className="inline-flex items-center gap-2 text-[#DAF1DE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedGallery.allowDownload}
                      onChange={() => void handleToggleGalleryFlag('allowDownload')}
                      className="accent-[#8EB69B]"
                    />
                    {lang === 'fr' ? 'Téléchargements autorisés' : 'Downloads enabled'}
                  </label>
                </div>

                <form onSubmit={handleRotateAccessCode} className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <label htmlFor="rotate-code" className="text-xs text-[#8EB69B] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'fr' ? 'Changer le code d’accès' : 'Change access code'}
                    </label>
                    <input
                      id="rotate-code"
                      type="text"
                      maxLength={LIMITS.accessCodeMax}
                      value={newCodeDraft}
                      onChange={(e) => setNewCodeDraft(e.target.value.toUpperCase())}
                      className="w-full min-h-[40px] px-3 bg-[#0A0A0A] border border-[#235347] rounded text-sm font-mono tracking-wider text-[#DAF1DE]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewCodeDraft(generateAccessCode())}
                    className="min-h-[40px] px-3 rounded border border-[#163832] bg-[#0B2B26] text-xs text-[#DAF1DE] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    disabled={rotatingCode || newCodeDraft === selectedMeta.accessCode}
                    className="min-h-[40px] px-4 rounded bg-[#235347] hover:bg-[#8EB69B] text-[#DAF1DE] hover:text-[#0A0A0A] disabled:opacity-50 text-xs font-medium cursor-pointer"
                  >
                    {rotatingCode
                      ? lang === 'fr'
                        ? 'Mise à jour...'
                        : 'Updating...'
                      : lang === 'fr'
                        ? 'Appliquer le nouveau code'
                        : 'Update code'}
                  </button>
                </form>
              </div>

              {/* Add Photo to Client Gallery */}
              <form onSubmit={handleAddPhoto} className="space-y-3 border-b border-[#163832] pb-5">
                <h4 className="text-xs uppercase tracking-wider text-[#8EB69B]">
                  {lang === 'fr' ? 'Ajouter une photo à livrer' : 'Add a deliverable photo'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.photoTitle}
                    value={photoTitle}
                    onChange={(e) => setPhotoTitle(e.target.value)}
                    placeholder={lang === 'fr' ? 'Titre de la photo *' : 'Photo title *'}
                    className="min-h-[40px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
                  />
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.photoUrl}
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://... ou /assets/..."
                    className="min-h-[40px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {cloudinaryConfigured && (
                    <label className="min-h-[38px] px-3.5 py-2 rounded border border-[#235347] bg-[#0B2B26] text-xs font-medium text-[#DAF1DE] inline-flex items-center gap-2 cursor-pointer hover:border-[#8EB69B]">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      {uploadingPhoto
                        ? lang === 'fr'
                          ? 'Envoi...'
                          : 'Uploading...'
                        : lang === 'fr'
                          ? 'Envoyer via Cloudinary'
                          : 'Upload via Cloudinary'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleUploadClientPhoto(e)}
                        className="sr-only"
                      />
                    </label>
                  )}
                  <button
                    type="submit"
                    disabled={addingPhoto}
                    className="min-h-[38px] px-4 py-2 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] text-xs font-medium cursor-pointer"
                  >
                    {addingPhoto
                      ? lang === 'fr'
                        ? 'Ajout...'
                        : 'Adding...'
                      : lang === 'fr'
                        ? 'Ajouter cette photo'
                        : 'Add photo'}
                  </button>
                </div>
              </form>

              {/* Photos List */}
              <div className="space-y-3">
                <h4 className="text-xs uppercase tracking-wider text-[#8EB69B]">
                  {lang === 'fr'
                    ? `Photos livrées (${selectedPhotos.length})`
                    : `Deliverable photos (${selectedPhotos.length})`}
                </h4>
                {selectedPhotos.length === 0 ? (
                  <p className="text-xs text-[#8EB69B]">
                    {lang === 'fr'
                      ? 'Aucune photo dans cette galerie.'
                      : 'No photos in this gallery yet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {selectedPhotos.map((p) => (
                      <div
                        key={p.id}
                        className="rounded border border-[#163832] bg-[#0A0A0A]/70 overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] w-full bg-[#0A0A0A] overflow-hidden">
                          <img
                            src={optimizeCloudinaryUrl(p.imageUrl, 500)}
                            alt={p.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="p-3 space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-[#DAF1DE] truncate">{p.title}</p>
                            <button
                              type="button"
                              onClick={() => void handleDeletePhoto(p)}
                              aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                              className="text-red-300/80 hover:text-red-200 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8EB69B] tabular-nums">
                              {p.downloadCount} {lang === 'fr' ? 'téléch.' : 'dl'}
                            </span>
                            <ConsentBadge value={p.publicConsent} lang={lang} />
                          </div>
                          {p.publicConsent === 'yes' && (
                            <button
                              type="button"
                              disabled={publishingId === p.id}
                              onClick={() => void handlePublishToPortfolio(p)}
                              className="w-full min-h-[34px] px-2.5 py-1 rounded bg-[#235347] hover:bg-[#8EB69B] text-[#DAF1DE] hover:text-[#0A0A0A] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Share2 className="w-3 h-3" aria-hidden="true" />
                              {publishingId === p.id
                                ? lang === 'fr'
                                  ? 'Publication...'
                                  : 'Publishing...'
                                : lang === 'fr'
                                  ? 'Publier au portfolio'
                                  : 'Publish to portfolio'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
