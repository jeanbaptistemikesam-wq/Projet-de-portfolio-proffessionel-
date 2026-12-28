import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { clampString, LIMITS } from '../../lib/validation';
import type { AppSettings, Language } from '../../types';

interface Props {
  lang: Language;
  settings: AppSettings;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({ lang, settings, onRefresh }: Props) {
  const [puzzleEnabled, setPuzzleEnabled] = useState(settings.puzzleEnabled);
  const [discount, setDiscount] = useState(settings.puzzleDiscountPercent);
  const [timeLimit, setTimeLimit] = useState(settings.puzzleTimeLimitMinutes);
  const [gridSize, setGridSize] = useState<3 | 4>(settings.puzzleGridSize);
  const [clientSpaceEnabled, setClientSpaceEnabled] = useState(settings.clientSpaceEnabled);
  const [defaultAllowDownload, setDefaultAllowDownload] = useState(settings.defaultAllowDownload);
  const [promoNoteFr, setPromoNoteFr] = useState(settings.promoNoteFr);
  const [promoNoteEn, setPromoNoteEn] = useState(settings.promoNoteEn);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setPuzzleEnabled(settings.puzzleEnabled);
    setDiscount(settings.puzzleDiscountPercent);
    setTimeLimit(settings.puzzleTimeLimitMinutes);
    setGridSize(settings.puzzleGridSize);
    setClientSpaceEnabled(settings.clientSpaceEnabled);
    setDefaultAllowDownload(settings.defaultAllowDownload);
    setPromoNoteFr(settings.promoNoteFr);
    setPromoNoteEn(settings.promoNoteEn);
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      await setDoc(doc(db, 'appSettings', 'main'), {
        puzzleEnabled,
        puzzleDiscountPercent: Math.max(1, Math.min(50, Math.round(Number(discount) || 10))),
        puzzleTimeLimitMinutes: Math.max(1, Math.min(60, Math.round(Number(timeLimit) || 10))),
        puzzleGridSize: gridSize === 4 ? 4 : 3,
        clientSpaceEnabled,
        defaultAllowDownload,
        promoNoteFr: clampString(promoNoteFr, LIMITS.promoNote),
        promoNoteEn: clampString(promoNoteEn, LIMITS.promoNote),
        updatedAt: serverTimestamp(),
      });
      setNotice(
        lang === 'fr' ? 'Paramètres enregistrés.' : 'Settings saved.'
      );
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'appSettings/main');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-3xl p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-8"
    >
      {notice && (
        <div role="status" className="p-3 rounded border border-[#235347] bg-[#0B2B26] text-xs text-[#DAF1DE]">
          {notice}
        </div>
      )}

      <div className="space-y-5 border-b border-[#163832] pb-6">
        <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
          {lang === 'fr' ? 'Paramètres du puzzle promotionnel' : 'Promo puzzle settings'}
        </h2>

        <label className="inline-flex items-center gap-2.5 text-sm text-[#DAF1DE] cursor-pointer">
          <input
            type="checkbox"
            checked={puzzleEnabled}
            onChange={(e) => setPuzzleEnabled(e.target.checked)}
            className="accent-[#8EB69B]"
          />
          {lang === 'fr' ? 'Afficher le puzzle sur la page d’accueil' : 'Show puzzle on homepage'}
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-discount" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Réduction (%)' : 'Discount (%)'}
            </label>
            <input
              id="set-discount"
              type="number"
              min={1}
              max={50}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-time" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Temps limite (min)' : 'Time limit (min)'}
            </label>
            <input
              id="set-time"
              type="number"
              min={1}
              max={60}
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE] tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-grid" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Difficulté' : 'Grid size'}
            </label>
            <select
              id="set-grid"
              value={gridSize}
              onChange={(e) => setGridSize(Number(e.target.value) === 4 ? 4 : 3)}
              className="w-full min-h-[42px] px-3 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
            >
              <option value={3}>3 × 3 (9 {lang === 'fr' ? 'pièces' : 'tiles'})</option>
              <option value={4}>4 × 4 (16 {lang === 'fr' ? 'pièces' : 'tiles'})</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-note-fr" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Consigne code promo (FR)' : 'Promo note (FR)'}
            </label>
            <textarea
              id="set-note-fr"
              rows={2}
              maxLength={LIMITS.promoNote}
              value={promoNoteFr}
              onChange={(e) => setPromoNoteFr(e.target.value)}
              className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-note-en" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Consigne code promo (EN)' : 'Promo note (EN)'}
            </label>
            <textarea
              id="set-note-en"
              rows={2}
              maxLength={LIMITS.promoNote}
              value={promoNoteEn}
              onChange={(e) => setPromoNoteEn(e.target.value)}
              className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
          {lang === 'fr' ? 'Paramètres de l’espace client' : 'Client space settings'}
        </h2>

        <div className="flex flex-col gap-3 text-sm text-[#DAF1DE]">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={clientSpaceEnabled}
              onChange={(e) => setClientSpaceEnabled(e.target.checked)}
              className="accent-[#8EB69B]"
            />
            {lang === 'fr' ? 'Activer l’accès public à l’espace privé client' : 'Enable private client space access'}
          </label>
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={defaultAllowDownload}
              onChange={(e) => setDefaultAllowDownload(e.target.checked)}
              className="accent-[#8EB69B]"
            />
            {lang === 'fr'
              ? 'Autoriser les téléchargements par défaut sur les nouvelles galeries'
              : 'Allow downloads by default on new galleries'}
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[44px] px-6 py-2.5 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
      >
        <Save className="w-4 h-4" aria-hidden="true" />
        {saving
          ? lang === 'fr'
            ? 'Enregistrement...'
            : 'Saving...'
          : lang === 'fr'
            ? 'Enregistrer les paramètres'
            : 'Save settings'}
      </button>
    </form>
  );
}
