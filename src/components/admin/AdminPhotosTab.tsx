import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { FolderPlus, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { destroyCloudinaryAsset, uploadSignedToCloudinary } from '../../lib/cloudinary';
import { DEFAULT_PHOTOS, PHOTO_CATEGORIES } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { getCategoryLabel } from '../../lib/i18n';
import {
  CATEGORY_SLUG_REGEX,
  categorySlugify,
  clampString,
  isSafeAssetUrl,
  LIMITS,
  optimizeCloudinaryUrl,
} from '../../lib/validation';
import type { CustomCategory, Language, PhotoCategory, PhotoItem } from '../../types';

interface Props {
  lang: Language;
  photos: PhotoItem[];
  customCategories?: CustomCategory[];
  isFromFirestore: boolean;
  cloudinaryConfigured: boolean;
  onRefresh: () => Promise<void>;
}

const emptyForm = {
  titleFr: '',
  titleEn: '',
  category: 'editorial' as PhotoCategory,
  descriptionFr: '',
  descriptionEn: '',
  locationFr: '',
  locationEn: '',
  year: String(new Date().getFullYear()),
  imageUrl: '',
  publicId: '',
  width: 0,
  height: 0,
  cameraMeta: '',
  featured: false,
  sortOrder: 0,
};

export function AdminPhotosTab({
  lang,
  photos,
  customCategories = [],
  isFromFirestore,
  cloudinaryConfigured,
  onRefresh,
}: Props) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [newCatFr, setNewCatFr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [catFeedback, setCatFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const allCategoryIds: PhotoCategory[] = [
    ...PHOTO_CATEGORIES,
    ...customCategories.map((c) => c.id).filter((id) => !PHOTO_CATEGORIES.includes(id)),
  ];

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    setCatFeedback(null);
    const labelFr = clampString(newCatFr, LIMITS.categoryLabel);
    const labelEn = clampString(newCatEn || newCatFr, LIMITS.categoryLabel);
    const slug = categorySlugify(labelEn || labelFr);
    if (!labelFr || !CATEGORY_SLUG_REGEX.test(slug)) {
      setCatFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Entrez un nom de section valide (min. 2 lettres).' : 'Enter a valid section name (min. 2 letters).',
      });
      return;
    }
    if (allCategoryIds.includes(slug)) {
      setCatFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Cette section existe déjà.' : 'This section already exists.',
      });
      return;
    }
    setCatSaving(true);
    try {
      await setDoc(doc(db, 'siteCategories', slug), {
        labelFr,
        labelEn,
        sortOrder: customCategories.length + 10,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewCatFr('');
      setNewCatEn('');
      await onRefresh();
      setCatFeedback({
        kind: 'ok',
        text: lang === 'fr' ? 'Nouvelle section ajoutée au portfolio.' : 'New section added to portfolio.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `siteCategories/${slug}`);
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: CustomCategory) => {
    try {
      await deleteDoc(doc(db, 'siteCategories', cat.id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `siteCategories/${cat.id}`);
    }
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setFeedback(null);
    if (!file.type.startsWith('image/')) {
      setFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Veuillez choisir un fichier image.' : 'Please choose an image file.',
      });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Image trop lourde (max 15 Mo).' : 'Image exceeds 15 MB limit.',
      });
      return;
    }

    setUploading(true);
    try {
      const result = await uploadSignedToCloudinary(file, 'portfolio', 'image');
      setForm((prev) => ({
        ...prev,
        imageUrl: result.secureUrl,
        publicId: result.publicId,
        width: result.width,
        height: result.height,
      }));
      setFeedback({
        kind: 'ok',
        text:
          lang === 'fr'
            ? 'Image envoyée sur Cloudinary. Complétez les infos puis enregistrez.'
            : 'Uploaded to Cloudinary. Complete metadata and save.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.titleFr.trim() || !form.titleEn.trim()) {
      setFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Les titres FR et EN sont requis.' : 'Both FR and EN titles are required.',
      });
      return;
    }
    if (!isSafeAssetUrl(form.imageUrl, false)) {
      setFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'URL d’image HTTPS ou /assets/... invalide.' : 'Valid HTTPS or /assets/... image URL required.',
      });
      return;
    }

    setSaving(true);
    try {
      const baseData = {
        titleFr: clampString(form.titleFr, LIMITS.photoTitle),
        titleEn: clampString(form.titleEn, LIMITS.photoTitle),
        category: form.category,
        descriptionFr: clampString(form.descriptionFr, LIMITS.photoDescription),
        descriptionEn: clampString(form.descriptionEn, LIMITS.photoDescription),
        locationFr: clampString(form.locationFr, LIMITS.photoLocation),
        locationEn: clampString(form.locationEn, LIMITS.photoLocation),
        year: clampString(form.year, LIMITS.photoYear),
        imageUrl: clampString(form.imageUrl, LIMITS.photoUrl),
        publicId: clampString(form.publicId, LIMITS.publicId),
        width: Math.max(0, Math.min(25000, Math.round(Number(form.width) || 0))),
        height: Math.max(0, Math.min(25000, Math.round(Number(form.height) || 0))),
        cameraMeta: clampString(form.cameraMeta, LIMITS.cameraMeta),
        featured: Boolean(form.featured),
        sortOrder: Math.max(0, Math.min(100000, Math.round(Number(form.sortOrder) || 0))),
      };

      if (editingId) {
        await updateDoc(doc(db, 'photos', editingId), {
          ...baseData,
          updatedAt: serverTimestamp(),
        });
      } else {
        const ref = doc(collection(db, 'photos'));
        await setDoc(ref, {
          ...baseData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setForm(emptyForm);
      setEditingId(null);
      await onRefresh();
      setFeedback({
        kind: 'ok',
        text: lang === 'fr' ? 'Photographie enregistrée.' : 'Photograph saved.',
      });
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, 'photos');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (photo: PhotoItem) => {
    setEditingId(photo.id);
    setForm({
      titleFr: photo.titleFr,
      titleEn: photo.titleEn,
      category: photo.category,
      descriptionFr: photo.descriptionFr,
      descriptionEn: photo.descriptionEn,
      locationFr: photo.locationFr,
      locationEn: photo.locationEn,
      year: photo.year,
      imageUrl: photo.imageUrl,
      publicId: photo.publicId,
      width: photo.width,
      height: photo.height,
      cameraMeta: photo.cameraMeta,
      featured: photo.featured,
      sortOrder: photo.sortOrder,
    });
    setFeedback(null);
  };

  const handleDelete = async (photo: PhotoItem) => {
    try {
      await deleteDoc(doc(db, 'photos', photo.id));
      if (photo.publicId && cloudinaryConfigured) {
        void destroyCloudinaryAsset(photo.publicId, 'image');
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `photos/${photo.id}`);
    }
  };

  const handleImportDefaults = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      for (const p of DEFAULT_PHOTOS) {
        await setDoc(doc(db, 'photos', p.id), {
          titleFr: p.titleFr,
          titleEn: p.titleEn,
          category: p.category,
          descriptionFr: p.descriptionFr,
          descriptionEn: p.descriptionEn,
          locationFr: p.locationFr,
          locationEn: p.locationEn,
          year: p.year,
          imageUrl: p.imageUrl,
          publicId: p.publicId,
          width: p.width,
          height: p.height,
          cameraMeta: p.cameraMeta,
          featured: p.featured,
          sortOrder: p.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
      setFeedback({
        kind: 'ok',
        text:
          lang === 'fr'
            ? 'Les 8 photos existantes ont été importées dans Firestore.'
            : 'All 8 existing photographs were imported into Firestore.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'photos');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      {!isFromFirestore && (
        <div className="p-5 rounded-md bg-[#051F20] border border-[#235347] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#DAF1DE]/85">
            {lang === 'fr'
              ? 'Les 8 photos intégrées sont affichées. Importez-les dans Firestore avant d’ajouter ou modifier librement vos galeries.'
              : 'The 8 built-in photos are displayed. Import them into Firestore before adding or editing freely.'}
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleImportDefaults()}
            className="min-h-[40px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded cursor-pointer"
          >
            {lang === 'fr' ? 'Importer les 8 photos' : 'Import 8 photos'}
          </button>
        </div>
      )}
      {/* Custom Portfolio Sections Manager */}
      <div className="p-6 rounded-md bg-[#051F20] border border-[#163832] space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] inline-flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-[#8EB69B]" aria-hidden="true" />
            {lang === 'fr' ? 'Sections du portfolio (catégories)' : 'Portfolio sections (categories)'}
          </h2>
          <p className="text-xs text-[#8EB69B]">
            {lang === 'fr'
              ? 'Ajoutez librement une nouvelle section (ex. Mariages, Œuvres d’art, Noir & Blanc, Architecture) visible dans les filtres du portfolio.'
              : 'Add custom sections (e.g. Weddings, Artworks, Black & White, Architecture) displayed as portfolio filter tabs.'}
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={newCatFr}
            onChange={(e) => setNewCatFr(e.target.value)}
            maxLength={LIMITS.categoryLabel}
            placeholder={lang === 'fr' ? 'Nom FR (ex. Œuvres d’art)' : 'FR label (e.g. Œuvres d’art)'}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
          <input
            type="text"
            value={newCatEn}
            onChange={(e) => setNewCatEn(e.target.value)}
            maxLength={LIMITS.categoryLabel}
            placeholder={lang === 'fr' ? 'Nom EN (ex. Artworks)' : 'EN label (e.g. Artworks)'}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
          <button
            type="submit"
            disabled={catSaving}
            className="min-h-[42px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] disabled:opacity-60 rounded transition-colors cursor-pointer"
          >
            {catSaving
              ? '...'
              : lang === 'fr' ? 'Ajouter la section' : 'Add section'}
          </button>
        </form>

        {catFeedback && (
          <p
            role="status"
            className={`text-xs ${catFeedback.kind === 'ok' ? 'text-[#8EB69B]' : 'text-red-300'}`}
          >
            {catFeedback.text}
          </p>
        )}

        {customCategories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {customCategories.map((cat) => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#235347] bg-[#0B2B26] text-xs text-[#DAF1DE]"
              >
                <span>{lang === 'fr' ? cat.labelFr : cat.labelEn}</span>
                <button
                  type="button"
                  onClick={() => void handleDeleteCategory(cat)}
                  className="text-red-300 hover:text-red-200 cursor-pointer"
                  aria-label={`${lang === 'fr' ? 'Supprimer' : 'Delete'} ${cat.labelFr}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
            {editingId
              ? lang === 'fr' ? 'Modifier la photo ou l’œuvre' : 'Edit photo or artwork'
              : lang === 'fr' ? 'Déposer une photo ou œuvre' : 'Upload photo or artwork'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="text-xs text-[#8EB69B] hover:text-[#DAF1DE] cursor-pointer"
            >
              {lang === 'fr' ? 'Annuler la modification' : 'Cancel edit'}
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3 rounded text-sm border ${
              feedback.kind === 'ok'
                ? 'border-[#235347] bg-[#0B2B26] text-[#DAF1DE]'
                : 'border-red-400/40 bg-red-950/30 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2 md:col-span-2">
            <label className="block text-xs font-medium text-[#8EB69B]">
              {lang === 'fr' ? 'Envoi signé Cloudinary' : 'Signed Cloudinary upload'}
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="min-h-[44px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded inline-flex items-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-4 h-4" aria-hidden="true" />
                {uploading
                  ? lang === 'fr' ? 'Envoi en cours...' : 'Uploading...'
                  : lang === 'fr' ? 'Choisir une image' : 'Choose image'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  className="sr-only"
                  onChange={(e) => void handleFileChange(e.target.files?.[0] || null)}
                />
              </label>
              {form.imageUrl && isSafeAssetUrl(form.imageUrl) && (
                <img
                  src={optimizeCloudinaryUrl(form.imageUrl, 240)}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 object-cover rounded border border-[#163832]"
                />
              )}
            </div>
          </div>

          <input
            type="text"
            placeholder={lang === 'fr' ? 'URL HTTPS Cloudinary ou /assets/... (auto après envoi)' : 'HTTPS image URL or /assets/... (auto after upload)'}
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            required
            maxLength={LIMITS.photoUrl}
            className="md:col-span-2 min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <input
            type="text"
            placeholder={lang === 'fr' ? 'Titre (FR) *' : 'Title (FR) *'}
            value={form.titleFr}
            onChange={(e) => setForm({ ...form, titleFr: e.target.value })}
            required
            maxLength={LIMITS.photoTitle}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />
          <input
            type="text"
            placeholder={lang === 'fr' ? 'Titre (EN) *' : 'Title (EN) *'}
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            required
            maxLength={LIMITS.photoTitle}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as PhotoCategory })}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          >
            {allCategoryIds.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat, lang, customCategories)}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder={lang === 'fr' ? 'Année (ex. 2026)' : 'Year (e.g. 2026)'}
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
            maxLength={LIMITS.photoYear}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <input
            type="text"
            placeholder={lang === 'fr' ? 'Lieu (FR)' : 'Location (FR)'}
            value={form.locationFr}
            onChange={(e) => setForm({ ...form, locationFr: e.target.value })}
            maxLength={LIMITS.photoLocation}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />
          <input
            type="text"
            placeholder={lang === 'fr' ? 'Lieu (EN)' : 'Location (EN)'}
            value={form.locationEn}
            onChange={(e) => setForm({ ...form, locationEn: e.target.value })}
            maxLength={LIMITS.photoLocation}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <textarea
            rows={2}
            placeholder={lang === 'fr' ? 'Description (FR)' : 'Description (FR)'}
            value={form.descriptionFr}
            onChange={(e) => setForm({ ...form, descriptionFr: e.target.value })}
            maxLength={LIMITS.photoDescription}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />
          <textarea
            rows={2}
            placeholder={lang === 'fr' ? 'Description (EN)' : 'Description (EN)'}
            value={form.descriptionEn}
            onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            maxLength={LIMITS.photoDescription}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <input
            type="text"
            placeholder="EXIF (ex. 50mm · f/1.8 · ISO 100)"
            value={form.cameraMeta}
            onChange={(e) => setForm({ ...form, cameraMeta: e.target.value })}
            maxLength={LIMITS.cameraMeta}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
          />

          <div className="flex flex-wrap items-center gap-5">
            <input
              type="number"
              min={0}
              max={100000}
              placeholder={lang === 'fr' ? 'Ordre' : 'Order'}
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              className="w-28 min-h-[42px] px-3 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B] tabular-nums"
              aria-label={lang === 'fr' ? 'Ordre d’affichage' : 'Display order'}
            />
            <label className="inline-flex items-center gap-2 text-sm text-[#DAF1DE] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#8EB69B]"
              />
              {lang === 'fr' ? 'Mettre en avant sur l’accueil' : 'Feature on home page'}
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 rounded transition-colors cursor-pointer"
        >
          {saving
            ? lang === 'fr' ? 'Enregistrement...' : 'Saving...'
            : editingId
              ? lang === 'fr' ? 'Mettre à jour' : 'Update'
              : lang === 'fr' ? 'Publier la photo' : 'Publish photo'}
        </button>
      </form>

      <div className="space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#DAF1DE]">
          {lang === 'fr' ? `Bibliothèque (${photos.length})` : `Library (${photos.length})`}
        </h3>
        {photos.length === 0 ? (
          <p className="text-sm text-[#8EB69B]">
            {lang === 'fr' ? 'Aucune photo enregistrée pour le moment.' : 'No photographs saved yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-md bg-[#051F20] border border-[#163832] overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-[4/3] w-full bg-[#0A0A0A]">
                  <img
                    src={optimizeCloudinaryUrl(photo.imageUrl, 600)}
                    alt={lang === 'fr' ? photo.titleFr : photo.titleEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#DAF1DE] truncate">
                      {lang === 'fr' ? photo.titleFr : photo.titleEn}
                    </p>
                    <p className="text-xs text-[#8EB69B]">
                      {getCategoryLabel(photo.category, lang, customCategories)}
                      {photo.featured ? (lang === 'fr' ? ' · En avant' : ' · Featured') : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(photo)}
                      className="px-2.5 py-1.5 text-xs border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded cursor-pointer"
                    >
                      {lang === 'fr' ? 'Éditer' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(photo)}
                      className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                      aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
