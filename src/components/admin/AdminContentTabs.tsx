import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Eye, EyeOff, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { StarRatingDisplay } from '../EmojiCommentBox';
import { destroyCloudinaryAsset, uploadSignedToCloudinary } from '../../lib/cloudinary';
import { DEFAULT_EXPERIENCE, DEFAULT_SERVICES } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  clampString,
  isSafeHttpsUrl,
  LIMITS,
  optimizeCloudinaryUrl,
  SLUG_REGEX,
  slugify,
} from '../../lib/validation';
import type {
  ArticleItem,
  ClientReviewItem,
  ExperienceItem,
  ExperienceKind,
  Language,
  PhotoCommentItem,
  ServiceIconName,
  ServiceItem,
  TestimonialItem,
} from '../../types';

const SERVICE_ICONS: ServiceIconName[] = ['heart', 'user', 'sparkles', 'package', 'calendar', 'video', 'camera', 'idcard'];

/* -------------------- Services Tab -------------------- */
export function AdminServicesTab({
  lang,
  services,
  isFromFirestore,
  onRefresh,
}: {
  lang: Language;
  services: ServiceItem[];
  isFromFirestore: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [icon, setIcon] = useState<ServiceIconName>('camera');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionFr, setDescriptionFr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [deliverablesFr, setDeliverablesFr] = useState('');
  const [deliverablesEn, setDeliverablesEn] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setEditingId(null);
    setIcon('camera');
    setTitleFr('');
    setTitleEn('');
    setDescriptionFr('');
    setDescriptionEn('');
    setDeliverablesFr('');
    setDeliverablesEn('');
    setSortOrder(services.length + 1);
  };

  const handleImportDefaults = async () => {
    setBusy(true);
    try {
      for (const s of DEFAULT_SERVICES) {
        const ref = doc(db, 'services', s.id);
        await setDoc(ref, {
          icon: s.icon,
          titleFr: s.titleFr,
          titleEn: s.titleEn,
          descriptionFr: s.descriptionFr,
          descriptionEn: s.descriptionEn,
          deliverablesFr: s.deliverablesFr,
          deliverablesEn: s.deliverablesEn,
          sortOrder: s.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'services');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        icon,
        titleFr: clampString(titleFr, LIMITS.serviceTitle),
        titleEn: clampString(titleEn, LIMITS.serviceTitle),
        descriptionFr: clampString(descriptionFr, LIMITS.serviceDescription),
        descriptionEn: clampString(descriptionEn, LIMITS.serviceDescription),
        deliverablesFr: clampString(deliverablesFr, LIMITS.serviceDeliverables),
        deliverablesEn: clampString(deliverablesEn, LIMITS.serviceDeliverables),
        sortOrder: Math.max(0, Math.min(10000, Math.round(Number(sortOrder) || 0))),
      };
      if (editingId) {
        await updateDoc(doc(db, 'services', editingId), { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(collection(db, 'services')), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      reset();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, 'services');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {!isFromFirestore && (
        <div className="p-5 rounded-md bg-[#051F20] border border-[#235347] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#DAF1DE]/85">
            {lang === 'fr'
              ? 'Les 7 services de base sont affichés par défaut. Importez-les dans Firestore pour les modifier ou en ajouter.'
              : 'The 7 default services are shown. Import them into Firestore to edit or customize.'}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleImportDefaults()}
            className="min-h-[40px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded cursor-pointer"
          >
            {lang === 'fr' ? 'Importer les 7 services' : 'Import 7 services'}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
            {editingId
              ? lang === 'fr' ? 'Modifier le service' : 'Edit service'
              : lang === 'fr' ? 'Nouveau service' : 'New service'}
          </h2>
          {editingId && (
            <button type="button" onClick={reset} className="text-xs text-[#8EB69B] cursor-pointer">
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value as ServiceIconName)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          >
            {SERVICE_ICONS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            placeholder={lang === 'fr' ? 'Ordre' : 'Sort order'}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.serviceTitle}
            placeholder="Titre (FR) *"
            value={titleFr}
            onChange={(e) => setTitleFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.serviceTitle}
            placeholder="Title (EN) *"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={2}
            required
            maxLength={LIMITS.serviceDescription}
            placeholder="Description (FR) *"
            value={descriptionFr}
            onChange={(e) => setDescriptionFr(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={2}
            required
            maxLength={LIMITS.serviceDescription}
            placeholder="Description (EN) *"
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.serviceDeliverables}
            placeholder={lang === 'fr' ? 'Note devis (FR, sans tarif inventé)' : 'Quote note (FR)'}
            value={deliverablesFr}
            onChange={(e) => setDeliverablesFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.serviceDeliverables}
            placeholder="Quote note (EN)"
            value={deliverablesEn}
            onChange={(e) => setDeliverablesEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded cursor-pointer"
        >
          {editingId
            ? lang === 'fr' ? 'Mettre à jour' : 'Update'
            : lang === 'fr' ? 'Enregistrer le service' : 'Save service'}
        </button>
      </form>

      {isFromFirestore && (
        <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
          {services.map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#DAF1DE]">
                  {lang === 'fr' ? s.titleFr : s.titleEn}
                </p>
                <p className="text-xs text-[#8EB69B] line-clamp-1">
                  {lang === 'fr' ? s.descriptionFr : s.descriptionEn}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(s.id);
                    setIcon(s.icon);
                    setTitleFr(s.titleFr);
                    setTitleEn(s.titleEn);
                    setDescriptionFr(s.descriptionFr);
                    setDescriptionEn(s.descriptionEn);
                    setDeliverablesFr(s.deliverablesFr);
                    setDeliverablesEn(s.deliverablesEn);
                    setSortOrder(s.sortOrder);
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#235347] text-[#DAF1DE] rounded cursor-pointer"
                >
                  {lang === 'fr' ? 'Éditer' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'services', s.id));
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------- Experience Tab -------------------- */
export function AdminExperienceTab({
  lang,
  items,
  isFromFirestore,
  onRefresh,
}: {
  lang: Language;
  items: ExperienceItem[];
  isFromFirestore: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [periodFr, setPeriodFr] = useState('');
  const [periodEn, setPeriodEn] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [organizationFr, setOrganizationFr] = useState('');
  const [organizationEn, setOrganizationEn] = useState('');
  const [descriptionFr, setDescriptionFr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [kind, setKind] = useState<ExperienceKind>('experience');
  const [sortOrder, setSortOrder] = useState(1);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setEditingId(null);
    setPeriodFr('');
    setPeriodEn('');
    setTitleFr('');
    setTitleEn('');
    setOrganizationFr('');
    setOrganizationEn('');
    setDescriptionFr('');
    setDescriptionEn('');
    setKind('experience');
    setSortOrder(items.length + 1);
  };

  const handleImportDefaults = async () => {
    setBusy(true);
    try {
      for (const item of DEFAULT_EXPERIENCE) {
        await setDoc(doc(db, 'experience', item.id), {
          periodFr: item.periodFr,
          periodEn: item.periodEn,
          titleFr: item.titleFr,
          titleEn: item.titleEn,
          organizationFr: item.organizationFr,
          organizationEn: item.organizationEn,
          descriptionFr: item.descriptionFr,
          descriptionEn: item.descriptionEn,
          kind: item.kind,
          sortOrder: item.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'experience');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        periodFr: clampString(periodFr, LIMITS.expPeriod),
        periodEn: clampString(periodEn, LIMITS.expPeriod),
        titleFr: clampString(titleFr, LIMITS.expTitle),
        titleEn: clampString(titleEn, LIMITS.expTitle),
        organizationFr: clampString(organizationFr, LIMITS.expOrg),
        organizationEn: clampString(organizationEn, LIMITS.expOrg),
        descriptionFr: clampString(descriptionFr, LIMITS.expDescription),
        descriptionEn: clampString(descriptionEn, LIMITS.expDescription),
        kind,
        sortOrder: Math.max(0, Math.min(10000, Math.round(Number(sortOrder) || 0))),
      };
      if (editingId) {
        await updateDoc(doc(db, 'experience', editingId), { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(collection(db, 'experience')), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      reset();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, 'experience');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {!isFromFirestore && (
        <div className="p-5 rounded-md bg-[#051F20] border border-[#235347] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#DAF1DE]/85">
            {lang === 'fr'
              ? 'Les étapes issues de votre biographie sont affichées. Importez-les pour ajouter des formations, diplômes ou expériences.'
              : 'Milestones from your bio are displayed. Import them to add education or more roles.'}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleImportDefaults()}
            className="min-h-[40px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] rounded cursor-pointer"
          >
            {lang === 'fr' ? 'Importer le parcours' : 'Import journey'}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
            {editingId
              ? lang === 'fr' ? 'Modifier l’étape' : 'Edit entry'
              : lang === 'fr' ? 'Ajouter une étape / formation' : 'Add entry / education'}
          </h2>
          {editingId && (
            <button type="button" onClick={reset} className="text-xs text-[#8EB69B] cursor-pointer">
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as ExperienceKind)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          >
            <option value="experience">{lang === 'fr' ? 'Expérience' : 'Experience'}</option>
            <option value="milestone">{lang === 'fr' ? 'Étape' : 'Milestone'}</option>
            <option value="education">{lang === 'fr' ? 'Formation / Diplôme' : 'Education'}</option>
          </select>
          <input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            placeholder={lang === 'fr' ? 'Ordre' : 'Order'}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.expPeriod}
            placeholder="Période (FR) *"
            value={periodFr}
            onChange={(e) => setPeriodFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.expPeriod}
            placeholder="Period (EN) *"
            value={periodEn}
            onChange={(e) => setPeriodEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.expTitle}
            placeholder="Titre (FR) *"
            value={titleFr}
            onChange={(e) => setTitleFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.expTitle}
            placeholder="Title (EN) *"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.expOrg}
            placeholder="Organisation / Lieu (FR)"
            value={organizationFr}
            onChange={(e) => setOrganizationFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.expOrg}
            placeholder="Organization / Place (EN)"
            value={organizationEn}
            onChange={(e) => setOrganizationEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={2}
            required
            maxLength={LIMITS.expDescription}
            placeholder="Description (FR) *"
            value={descriptionFr}
            onChange={(e) => setDescriptionFr(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={2}
            required
            maxLength={LIMITS.expDescription}
            placeholder="Description (EN) *"
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded cursor-pointer"
        >
          {editingId
            ? lang === 'fr' ? 'Mettre à jour' : 'Update'
            : lang === 'fr' ? 'Ajouter' : 'Add'}
        </button>
      </form>

      {isFromFirestore && (
        <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
          {items.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#DAF1DE]">
                  {lang === 'fr' ? item.titleFr : item.titleEn}
                </p>
                <p className="text-xs text-[#8EB69B]">
                  {lang === 'fr' ? item.periodFr : item.periodEn} · {item.kind}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setPeriodFr(item.periodFr);
                    setPeriodEn(item.periodEn);
                    setTitleFr(item.titleFr);
                    setTitleEn(item.titleEn);
                    setOrganizationFr(item.organizationFr);
                    setOrganizationEn(item.organizationEn);
                    setDescriptionFr(item.descriptionFr);
                    setDescriptionEn(item.descriptionEn);
                    setKind(item.kind);
                    setSortOrder(item.sortOrder);
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#235347] text-[#DAF1DE] rounded cursor-pointer"
                >
                  {lang === 'fr' ? 'Éditer' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'experience', item.id));
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------- Testimonials Tab -------------------- */
export function AdminTestimonialsTab({
  lang,
  testimonials,
  clientReviews,
  publicComments,
  onRefresh,
}: {
  lang: Language;
  testimonials: TestimonialItem[];
  clientReviews: ClientReviewItem[];
  publicComments: PhotoCommentItem[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [roleFr, setRoleFr] = useState('');
  const [roleEn, setRoleEn] = useState('');
  const [quoteFr, setQuoteFr] = useState('');
  const [quoteEn, setQuoteEn] = useState('');
  const [projectRef, setProjectRef] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setEditingId(null);
    setAuthorName('');
    setRoleFr('');
    setRoleEn('');
    setQuoteFr('');
    setQuoteEn('');
    setProjectRef('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        authorName: clampString(authorName, LIMITS.testimonialAuthor),
        roleFr: clampString(roleFr, LIMITS.testimonialRole),
        roleEn: clampString(roleEn, LIMITS.testimonialRole),
        quoteFr: clampString(quoteFr, LIMITS.testimonialQuote),
        quoteEn: clampString(quoteEn, LIMITS.testimonialQuote),
        projectRef: clampString(projectRef, LIMITS.testimonialProject),
      };
      if (editingId) {
        await updateDoc(doc(db, 'testimonials', editingId), { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(collection(db, 'testimonials')), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      reset();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(
        err,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        'testimonials'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <p className="text-sm text-[#8EB69B]">
        {lang === 'fr'
          ? 'La page Témoignages est ouverte au public : les clients peuvent y laisser une note d’appréciation et des commentaires avec émojis. Modérez leurs retours ci-dessous.'
          : 'The Testimonials page is open to the public: clients can leave star ratings and emoji comments. Moderate submissions below.'}
      </p>

      <form
        onSubmit={handleSubmit}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            maxLength={LIMITS.testimonialAuthor}
            placeholder={lang === 'fr' ? 'Nom du client *' : 'Client name *'}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.testimonialProject}
            placeholder={lang === 'fr' ? 'Projet (optionnel)' : 'Project ref (optional)'}
            value={projectRef}
            onChange={(e) => setProjectRef(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.testimonialRole}
            placeholder="Rôle (FR)"
            value={roleFr}
            onChange={(e) => setRoleFr(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.testimonialRole}
            placeholder="Role (EN)"
            value={roleEn}
            onChange={(e) => setRoleEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={3}
            required
            maxLength={LIMITS.testimonialQuote}
            placeholder="Citation (FR) *"
            value={quoteFr}
            onChange={(e) => setQuoteFr(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={3}
            required
            maxLength={LIMITS.testimonialQuote}
            placeholder="Quote (EN) *"
            value={quoteEn}
            onChange={(e) => setQuoteEn(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded cursor-pointer"
        >
          {editingId
            ? lang === 'fr' ? 'Mettre à jour' : 'Update'
            : lang === 'fr' ? 'Publier le témoignage' : 'Publish testimonial'}
        </button>
      </form>

      <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
        {testimonials.length === 0 ? (
          <p className="p-5 text-sm text-[#8EB69B]">
            {lang === 'fr' ? 'Aucun témoignage enregistré.' : 'No testimonials yet.'}
          </p>
        ) : (
          testimonials.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#DAF1DE]">{t.authorName}</p>
                <p className="text-xs text-[#8EB69B] line-clamp-1">
                  {lang === 'fr' ? t.quoteFr : t.quoteEn}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(t.id);
                    setAuthorName(t.authorName);
                    setRoleFr(t.roleFr);
                    setRoleEn(t.roleEn);
                    setQuoteFr(t.quoteFr);
                    setQuoteEn(t.quoteEn);
                    setProjectRef(t.projectRef);
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#235347] text-[#DAF1DE] rounded cursor-pointer"
                >
                  {lang === 'fr' ? 'Éditer' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'testimonials', t.id));
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Submitted client reviews moderation */}
      <div className="space-y-3 border-t border-[#163832] pt-8">
        <h3 className="font-display text-2xl font-semibold text-[#DAF1DE]">
          {lang === 'fr'
            ? `Avis déposés par les clients (${clientReviews.length})`
            : `Client-submitted reviews (${clientReviews.length})`}
        </h3>
        <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
          {clientReviews.length === 0 ? (
            <p className="p-5 text-sm text-[#8EB69B]">
              {lang === 'fr' ? 'Aucun avis client soumis pour le moment.' : 'No client reviews submitted yet.'}
            </p>
          ) : (
            clientReviews.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#DAF1DE]">{r.authorName}</span>
                    <StarRatingDisplay value={r.rating} size="xs" />
                    {r.projectRef && <span className="text-xs text-[#8EB69B]">· {r.projectRef}</span>}
                    {!r.approved && (
                      <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-400/40 text-amber-200 text-[10px]">
                        {lang === 'fr' ? 'Masqué' : 'Hidden'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#DAF1DE]/85 whitespace-pre-wrap break-words">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateDoc(doc(db, 'clientReviews', r.id), { approved: !r.approved });
                      await onRefresh();
                    }}
                    title={r.approved ? (lang === 'fr' ? 'Masquer' : 'Hide') : lang === 'fr' ? 'Afficher' : 'Show'}
                    className="p-1.5 rounded border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] cursor-pointer"
                  >
                    {r.approved ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDoc(doc(db, 'clientReviews', r.id));
                      await onRefresh();
                    }}
                    aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Public photo comments moderation */}
      <div className="space-y-3 border-t border-[#163832] pt-8">
        <h3 className="font-display text-2xl font-semibold text-[#DAF1DE]">
          {lang === 'fr'
            ? `Commentaires sur les photos publiées (${publicComments.length})`
            : `Comments on published photos (${publicComments.length})`}
        </h3>
        <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
          {publicComments.length === 0 ? (
            <p className="p-5 text-sm text-[#8EB69B]">
              {lang === 'fr' ? 'Aucun commentaire sur les photos publiques.' : 'No comments on public photos yet.'}
            </p>
          ) : (
            publicComments.map((c) => (
              <div key={c.id} className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#DAF1DE]">{c.authorName}</span>
                    {c.rating > 0 && <StarRatingDisplay value={c.rating} size="xs" />}
                    <span className="text-[11px] font-mono text-[#8EB69B]/80">#{c.photoId}</span>
                  </div>
                  <p className="text-xs text-[#DAF1DE]/85 whitespace-pre-wrap break-words">{c.comment}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'publicPhotoComments', c.id));
                    await onRefresh();
                  }}
                  aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                  className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------- Blog Articles Tab -------------------- */
export function AdminArticlesTab({
  lang,
  articles,
  cloudinaryConfigured,
  onRefresh,
}: {
  lang: Language;
  articles: ArticleItem[];
  cloudinaryConfigured: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [excerptFr, setExcerptFr] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [contentFr, setContentFr] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverPublicId, setCoverPublicId] = useState('');
  const [published, setPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const reset = () => {
    setEditingId(null);
    setSlug('');
    setTitleFr('');
    setTitleEn('');
    setExcerptFr('');
    setExcerptEn('');
    setContentFr('');
    setContentEn('');
    setCoverUrl('');
    setCoverPublicId('');
    setPublished(true);
    setErrMsg('');
  };

  const handleCoverUpload = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setErrMsg('');
    try {
      const res = await uploadSignedToCloudinary(file, 'article', 'image');
      setCoverUrl(res.secureUrl);
      setCoverPublicId(res.publicId);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    const finalSlug = slugify(slug || titleFr || titleEn);
    if (!finalSlug || !SLUG_REGEX.test(finalSlug)) {
      setErrMsg(lang === 'fr' ? 'Identifiant URL (slug) invalide.' : 'Invalid URL slug.');
      return;
    }
    if (!isSafeHttpsUrl(coverUrl, true)) {
      setErrMsg(lang === 'fr' ? 'URL de couverture HTTPS invalide.' : 'Invalid HTTPS cover URL.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        slug: clampString(finalSlug, LIMITS.articleSlug),
        titleFr: clampString(titleFr, LIMITS.articleTitle),
        titleEn: clampString(titleEn, LIMITS.articleTitle),
        excerptFr: clampString(excerptFr, LIMITS.articleExcerpt),
        excerptEn: clampString(excerptEn, LIMITS.articleExcerpt),
        contentFr: clampString(contentFr, LIMITS.articleContent),
        contentEn: clampString(contentEn, LIMITS.articleContent),
        coverUrl: clampString(coverUrl, LIMITS.photoUrl),
        coverPublicId: clampString(coverPublicId, LIMITS.publicId),
        published,
        publishedAt: serverTimestamp(),
      };
      if (editingId) {
        await updateDoc(doc(db, 'articles', editingId), { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(collection(db, 'articles')), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      reset();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, 'articles');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <p className="text-sm text-[#8EB69B]">
        {lang === 'fr'
          ? 'Le Blog reste masqué publiquement tant qu’aucun article publié n’existe. Les brouillons restent strictement privés.'
          : 'The Blog stays hidden until at least one article is published. Drafts remain strictly private.'}
      </p>

      <form
        onSubmit={handleSubmit}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-5"
      >
        {errMsg && <div className="p-3 rounded text-sm border border-red-400/40 text-red-200">{errMsg}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            maxLength={LIMITS.articleTitle}
            placeholder="Titre (FR) *"
            value={titleFr}
            onChange={(e) => {
              setTitleFr(e.target.value);
              if (!editingId && !slug) setSlug(slugify(e.target.value));
            }}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            required
            maxLength={LIMITS.articleTitle}
            placeholder="Title (EN) *"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <input
            type="text"
            maxLength={LIMITS.articleSlug}
            placeholder="slug-url"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <div className="flex items-center gap-3">
            <label className="min-h-[42px] px-4 py-2 text-xs font-medium bg-[#235347] text-[#DAF1DE] rounded inline-flex items-center gap-2 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploading ? '...' : lang === 'fr' ? 'Couverture' : 'Cover'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => void handleCoverUpload(e.target.files?.[0] || null)}
              />
            </label>
            <input
              type="url"
              maxLength={LIMITS.photoUrl}
              placeholder={lang === 'fr' ? 'Ou URL HTTPS couverture' : 'Or cover HTTPS URL'}
              value={coverUrl}
              onChange={(e) => {
                setCoverUrl(e.target.value);
                setCoverPublicId('');
              }}
              className="w-full min-h-[42px] px-3 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] outline-none focus:border-[#8EB69B]"
            />
            {coverUrl && isSafeHttpsUrl(coverUrl) && (
              <img
                src={optimizeCloudinaryUrl(coverUrl, 200)}
                alt="Cover preview"
                referrerPolicy="no-referrer"
                className="h-10 w-16 object-cover rounded border border-[#163832] shrink-0"
              />
            )}
          </div>
          <textarea
            rows={2}
            required
            maxLength={LIMITS.articleExcerpt}
            placeholder="Extrait (FR) *"
            value={excerptFr}
            onChange={(e) => setExcerptFr(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={2}
            required
            maxLength={LIMITS.articleExcerpt}
            placeholder="Excerpt (EN) *"
            value={excerptEn}
            onChange={(e) => setExcerptEn(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={5}
            required
            maxLength={LIMITS.articleContent}
            placeholder="Contenu complet (FR) *"
            value={contentFr}
            onChange={(e) => setContentFr(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
          <textarea
            rows={5}
            required
            maxLength={LIMITS.articleContent}
            placeholder="Full content (EN) *"
            value={contentEn}
            onChange={(e) => setContentEn(e.target.value)}
            className="px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-[#DAF1DE] cursor-pointer">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="accent-[#8EB69B]"
          />
          {lang === 'fr' ? 'Publier immédiatement' : 'Publish immediately'}
        </label>

        <div>
          <button
            type="submit"
            disabled={busy || uploading}
            className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded cursor-pointer"
          >
            {editingId
              ? lang === 'fr' ? 'Mettre à jour' : 'Update'
              : lang === 'fr' ? 'Enregistrer l’article' : 'Save article'}
          </button>
        </div>
      </form>

      <div className="divide-y divide-[#163832] border border-[#163832] rounded-md bg-[#051F20]">
        {articles.length === 0 ? (
          <p className="p-5 text-sm text-[#8EB69B]">
            {lang === 'fr' ? 'Aucun article enregistré.' : 'No articles yet.'}
          </p>
        ) : (
          articles.map((a) => (
            <div key={a.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#DAF1DE]">
                  {lang === 'fr' ? a.titleFr : a.titleEn}
                </p>
                <p className="text-xs text-[#8EB69B]">
                  {a.published
                    ? lang === 'fr' ? 'Publié' : 'Published'
                    : lang === 'fr' ? 'Brouillon' : 'Draft'}{' '}
                  · /{a.slug}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(a.id);
                    setSlug(a.slug);
                    setTitleFr(a.titleFr);
                    setTitleEn(a.titleEn);
                    setExcerptFr(a.excerptFr);
                    setExcerptEn(a.excerptEn);
                    setContentFr(a.contentFr);
                    setContentEn(a.contentEn);
                    setCoverUrl(a.coverUrl);
                    setCoverPublicId(a.coverPublicId);
                    setPublished(a.published);
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#235347] text-[#DAF1DE] rounded cursor-pointer"
                >
                  {lang === 'fr' ? 'Éditer' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'articles', a.id));
                    if (a.coverPublicId && cloudinaryConfigured) {
                      void destroyCloudinaryAsset(a.coverPublicId, 'image');
                    }
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
