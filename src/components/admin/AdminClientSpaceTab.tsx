import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Check,
  Copy,
  KeyRound,
  Lock,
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
  ClientPhotoAdminRecord,
  Language,
  PhotoCategory,
  PublicConsent,
} from '../../types';

interface Props {
  lang: Language;
  clientPhotos: ClientPhotoAdminRecord[];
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
  clientPhotos,
  settings,
  cloudinaryConfigured,
  onRefresh,
}: Props) {
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [publicId, setPublicId] = useState('');
  const [accessCode, setAccessCode] = useState(() => generateAccessCode());
  const [allowDownload, setAllowDownload] = useState(settings.defaultAllowDownload);
  const [uploading, setUploading] = useState(false);
  const [adding, setAdding] = useState(false);

  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [savingCodeId, setSavingCodeId] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const handleCopyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleUploadPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice('');
    try {
      const res = await uploadSignedToCloudinary(file, 'portfolio', 'image');
      setImageUrl(res.secureUrl);
      setPublicId(res.publicId);
      setFileName(clampString(file.name, LIMITS.fileName));
      if (!title.trim()) {
        setTitle(clampString(file.name.replace(/\.[^.]+$/, ''), LIMITS.photoTitle));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddPhoto = async (e: FormEvent) => {
    e.preventDefault();
    setNotice('');

    if (!isSafeAssetUrl(imageUrl)) {
      setNotice(
        lang === 'fr'
          ? 'URL invalide (utilisez https://... ou /assets/...).'
          : 'Invalid URL (use https://... or /assets/...).'
      );
      return;
    }

    const normalizedCode = normalizeAccessCode(accessCode);
    if (!ACCESS_CODE_REGEX.test(normalizedCode)) {
      setNotice(
        lang === 'fr'
          ? 'Le code doit contenir 4 à 32 caractères (lettres, chiffres, tirets).'
          : 'Code must be 4–32 characters (letters, numbers, hyphens).'
      );
      return;
    }

    setAdding(true);
    try {
      const photoRef = doc(collection(db, 'clientPhotos'));
      const photoId = photoRef.id;
      const codeHash = await sha256Hex(`${photoId}:${normalizedCode}`);

      const safeTitle = clampString(title || 'Photo client', LIMITS.photoTitle);
      const safeClient = clampString(clientName, LIMITS.clientName);
      const safeFile = clampString(
        fileName || `${safeTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}.jpg`,
        LIMITS.fileName
      );
      const safeUrl = clampString(imageUrl, LIMITS.photoUrl);
      const safePublicId = clampString(publicId, LIMITS.publicId);
      const sortOrder = clientPhotos.length + 1;

      const batch = writeBatch(db);
      // 1. Public metadata (NO imageUrl, NO accessCode)
      batch.set(photoRef, {
        title: safeTitle,
        clientName: safeClient,
        fileName: safeFile,
        active: true,
        allowDownload,
        downloadCount: 0,
        publicConsent: 'pending',
        sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // 2. Secret unlock payload keyed by SHA-256(photoId:accessCode)
      batch.set(doc(db, 'clientPhotoUnlocks', codeHash), {
        photoId,
        title: safeTitle,
        clientName: safeClient,
        fileName: safeFile,
        imageUrl: safeUrl,
        publicId: safePublicId,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // 3. Admin-only record keeping readable code & imageUrl
      batch.set(doc(db, 'clientPhotoAdmin', photoId), {
        codeHash,
        accessCode: normalizedCode,
        title: safeTitle,
        clientName: safeClient,
        fileName: safeFile,
        imageUrl: safeUrl,
        publicId: safePublicId,
        active: true,
        allowDownload,
        sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setTitle('');
      setClientName('');
      setImageUrl('');
      setFileName('');
      setPublicId('');
      setAccessCode(generateAccessCode());
      setNotice(
        lang === 'fr'
          ? `Photo ajoutée ! Code à transmettre au client : ${normalizedCode}`
          : `Photo added! Share this code with your client: ${normalizedCode}`
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'clientPhotos');
    } finally {
      setAdding(false);
    }
  };

  const handleToggleFlag = async (
    photo: ClientPhotoAdminRecord,
    field: 'active' | 'allowDownload'
  ) => {
    const nextVal = !photo[field];
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'clientPhotos', photo.id), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'clientPhotoAdmin', photo.id), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      if (field === 'active') {
        batch.update(doc(db, 'clientPhotoUnlocks', photo.codeHash), {
          active: nextVal,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `clientPhotos/${photo.id}`);
    }
  };

  const handleSaveNewCode = async (photo: ClientPhotoAdminRecord) => {
    const normalized = normalizeAccessCode(codeDraft);
    if (!ACCESS_CODE_REGEX.test(normalized)) {
      setNotice(
        lang === 'fr'
          ? 'Code invalide (4 à 32 caractères : lettres, chiffres, tirets).'
          : 'Invalid code (4–32 chars: letters, numbers, hyphens).'
      );
      return;
    }
    if (normalized === photo.accessCode) {
      setEditingCodeId(null);
      return;
    }

    setSavingCodeId(photo.id);
    setNotice('');
    try {
      const newHash = await sha256Hex(`${photo.id}:${normalized}`);
      const batch = writeBatch(db);
      batch.set(doc(db, 'clientPhotoUnlocks', newHash), {
        photoId: photo.id,
        title: photo.title,
        clientName: photo.clientName,
        fileName: photo.fileName,
        imageUrl: photo.imageUrl,
        publicId: photo.publicId,
        active: photo.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'clientPhotoAdmin', photo.id), {
        codeHash: newHash,
        accessCode: normalized,
        updatedAt: serverTimestamp(),
      });
      batch.delete(doc(db, 'clientPhotoUnlocks', photo.codeHash));
      await batch.commit();

      setEditingCodeId(null);
      setNotice(
        lang === 'fr'
          ? `Nouveau code pour « ${photo.title} » : ${normalized} (l’ancien ne fonctionne plus).`
          : `Updated code for "${photo.title}": ${normalized} (old code revoked).`
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `clientPhotoUnlocks/${photo.id}`);
    } finally {
      setSavingCodeId(null);
    }
  };

  const handleDeletePhoto = async (photo: ClientPhotoAdminRecord) => {
    try {
      if (photo.publicId && cloudinaryConfigured) {
        await destroyCloudinaryAsset(photo.publicId, 'image').catch(() => undefined);
      }
      const batch = writeBatch(db);
      batch.delete(doc(db, 'clientPhotos', photo.id));
      batch.delete(doc(db, 'clientPhotoUnlocks', photo.codeHash));
      batch.delete(doc(db, 'clientPhotoAdmin', photo.id));
      await batch.commit();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clientPhotos/${photo.id}`);
    }
  };

  const handlePublishToPortfolio = async (photo: ClientPhotoAdminRecord) => {
    if (photo.publicConsent !== 'yes') return;
    setPublishingId(photo.id);
    try {
      const newRef = doc(collection(db, 'photos'));
      const batch = writeBatch(db);
      batch.set(newRef, {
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
      await batch.commit();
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
      <div className="p-4 rounded-md border border-[#235347] bg-[#051F20]/70 text-xs text-[#8EB69B] leading-relaxed flex items-start gap-2.5">
        <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#8EB69B]" aria-hidden="true" />
        <p>
          {lang === 'fr'
            ? 'L’Espace client est ouvert sans mot de passe global. Chaque photo ajoutée ici possède son propre code : le client voit la carte verrouillée, saisit le code que vous lui donnez, puis ouvre et télécharge sa photo.'
            : 'The Client Space is open with no global password. Each photo added here has its own code: the client sees the locked card, enters the code you share, and then views and downloads the photo.'}
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="p-4 rounded border border-[#8EB69B]/50 bg-[#0B2B26] text-xs text-[#DAF1DE]"
        >
          {notice}
        </div>
      )}

      {/* Add Photo with Per-Photo Code Form */}
      <form
        onSubmit={handleAddPhoto}
        className="p-6 rounded-md bg-[#051F20] border border-[#163832] space-y-5"
      >
        <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#8EB69B]" aria-hidden="true" />
          {lang === 'fr' ? 'Ajouter une photo avec son code' : 'Add a photo with its own code'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            maxLength={LIMITS.photoTitle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'fr' ? 'Titre de la photo *' : 'Photo title *'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
          <input
            type="text"
            maxLength={LIMITS.clientName}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={lang === 'fr' ? 'Nom du client (optionnel)' : 'Client name (optional)'}
            className="min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            required
            maxLength={LIMITS.photoUrl}
            value={imageUrl}
            onChange={(e) => {
              setImageUrl(e.target.value);
              setPublicId('');
            }}
            placeholder={
              lang === 'fr'
                ? 'URL de la photo (https://... ou /assets/...) *'
                : 'Photo URL (https://... or /assets/...) *'
            }
            className="flex-1 min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
          {cloudinaryConfigured && (
            <label className="min-h-[42px] px-4 py-2 rounded border border-[#235347] bg-[#0B2B26] text-xs font-medium text-[#DAF1DE] inline-flex items-center justify-center gap-2 cursor-pointer hover:border-[#8EB69B] shrink-0">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {uploading
                ? lang === 'fr'
                  ? 'Envoi...'
                  : 'Uploading...'
                : lang === 'fr'
                  ? 'Importer Cloudinary'
                  : 'Upload Cloudinary'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleUploadPhoto(e)}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1 flex-1 min-w-[230px]">
            <label htmlFor="new-photo-code" className="text-xs text-[#8EB69B] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'fr'
                ? 'Code / mot de passe pour ouvrir cette photo *'
                : 'Code / password to open this photo *'}
            </label>
            <div className="flex gap-2">
              <input
                id="new-photo-code"
                type="text"
                required
                minLength={LIMITS.accessCodeMin}
                maxLength={LIMITS.accessCodeMax}
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                placeholder="EX: MARIE2026"
                className="flex-1 min-h-[42px] px-3 bg-[#0A0A0A] border border-[#235347] focus:border-[#8EB69B] rounded text-sm font-mono tracking-wider text-[#DAF1DE] outline-none"
              />
              <button
                type="button"
                onClick={() => setAccessCode(generateAccessCode())}
                title={lang === 'fr' ? 'Générer un code' : 'Generate code'}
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
            {lang === 'fr' ? 'Téléchargement autorisé' : 'Allow download'}
          </label>

          <button
            type="submit"
            disabled={adding || uploading}
            className="min-h-[42px] px-5 py-2 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium cursor-pointer"
          >
            {adding
              ? lang === 'fr'
                ? 'Ajout...'
                : 'Adding...'
              : lang === 'fr'
                ? 'Ajouter la photo'
                : 'Add photo'}
          </button>
        </div>
      </form>

      {/* Photos Grid */}
      <div className="space-y-4">
        <h3 className="text-xs uppercase tracking-wider text-[#8EB69B]">
          {lang === 'fr'
            ? `Photos dans l’espace client (${clientPhotos.length})`
            : `Photos in client space (${clientPhotos.length})`}
        </h3>

        {clientPhotos.length === 0 ? (
          <p className="p-8 rounded-md border border-dashed border-[#163832] text-center text-sm text-[#8EB69B]">
            {lang === 'fr'
              ? 'Aucune photo client ajoutée pour le moment.'
              : 'No client photos added yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {clientPhotos.map((p) => {
              const isEditingCode = editingCodeId === p.id;
              return (
                <article
                  key={p.id}
                  className="rounded-md border border-[#163832] bg-[#051F20] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#0A0A0A] overflow-hidden relative">
                    <img
                      src={optimizeCloudinaryUrl(p.imageUrl, 600)}
                      alt={p.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                    {!p.active && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-amber-950/80 border border-amber-400/50 text-amber-200 text-[10px] font-medium">
                        {lang === 'fr' ? 'Masquée' : 'Hidden'}
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-display text-xl font-semibold text-[#DAF1DE] truncate">
                            {p.title}
                          </h4>
                          {p.clientName && (
                            <p className="text-[#8EB69B] truncate">{p.clientName}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeletePhoto(p)}
                          aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                          className="p-1.5 rounded text-red-300/80 hover:text-red-200 hover:bg-red-950/40 cursor-pointer shrink-0"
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

                      {/* Code box */}
                      <div className="p-2.5 rounded border border-[#235347] bg-[#0A0A0A]/80 space-y-2">
                        {!isEditingCode ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-[#DAF1DE] tracking-wider truncate">
                              {p.accessCode}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleCopyCode(p.accessCode, p.id)}
                                className="px-2 py-1 rounded border border-[#235347] text-[10px] text-[#DAF1DE] hover:bg-[#163832] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {copiedId === p.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                {copiedId === p.id
                                  ? lang === 'fr'
                                    ? 'Copié'
                                    : 'Copied'
                                  : lang === 'fr'
                                    ? 'Copier'
                                    : 'Copy'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCodeId(p.id);
                                  setCodeDraft(p.accessCode);
                                }}
                                className="px-2 py-1 rounded border border-[#163832] text-[10px] text-[#8EB69B] hover:text-[#DAF1DE] cursor-pointer"
                              >
                                {lang === 'fr' ? 'Modifier' : 'Edit'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                maxLength={LIMITS.accessCodeMax}
                                value={codeDraft}
                                onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                                className="flex-1 min-h-[32px] px-2 bg-[#051F20] border border-[#235347] rounded font-mono text-xs text-[#DAF1DE]"
                              />
                              <button
                                type="button"
                                onClick={() => setCodeDraft(generateAccessCode())}
                                className="px-2 rounded border border-[#163832] bg-[#0B2B26] text-[#8EB69B] cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingCodeId(null)}
                                className="px-2.5 py-1 rounded text-[10px] text-[#8EB69B] cursor-pointer"
                              >
                                {lang === 'fr' ? 'Annuler' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={savingCodeId === p.id}
                                onClick={() => void handleSaveNewCode(p)}
                                className="px-2.5 py-1 rounded bg-[#DAF1DE] text-[#0A0A0A] text-[10px] font-medium cursor-pointer"
                              >
                                {savingCodeId === p.id
                                  ? '...'
                                  : lang === 'fr'
                                    ? 'Enregistrer'
                                    : 'Save'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#163832]">
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                        <label className="inline-flex items-center gap-1.5 text-[#DAF1DE] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={p.active}
                            onChange={() => void handleToggleFlag(p, 'active')}
                            className="accent-[#8EB69B]"
                          />
                          {lang === 'fr' ? 'Visible' : 'Visible'}
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[#DAF1DE] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={p.allowDownload}
                            onChange={() => void handleToggleFlag(p, 'allowDownload')}
                            className="accent-[#8EB69B]"
                          />
                          {lang === 'fr' ? 'Téléchargeable' : 'Downloadable'}
                        </label>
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
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
