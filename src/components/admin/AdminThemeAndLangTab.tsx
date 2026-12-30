import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Download, Globe, Palette, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { DEFAULT_SITE_THEME, THEME_PRESETS } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { buildLanguageTemplate, sanitizeLanguageOverrides } from '../../lib/i18n';
import {
  clampString,
  isSafeHexColor,
  LANG_CODE_REGEX,
  LIMITS,
  normalizeLangCode,
} from '../../lib/validation';
import type { CoreLanguage, CustomLanguageRecord, Language, SiteTheme } from '../../types';

interface Props {
  lang: Language;
  theme: SiteTheme;
  customLanguages: CustomLanguageRecord[];
  activeLangCode: string;
  onSelectLangCode: (code: string) => void;
  onRefresh: () => Promise<void>;
}

const COLOR_FIELDS: { key: keyof Omit<SiteTheme, 'presetId' | 'updatedAt'>; fr: string; en: string }[] = [
  { key: 'bg', fr: 'Arrière-plan principal', en: 'Primary background' },
  { key: 'surface', fr: 'Cartes & sections', en: 'Cards & surfaces' },
  { key: 'surfaceAlt', fr: 'Surfaces secondaires', en: 'Secondary surfaces' },
  { key: 'border', fr: 'Bordures', en: 'Borders' },
  { key: 'accent', fr: 'Accent / boutons', en: 'Accent / buttons' },
  { key: 'muted', fr: 'Textes secondaires', en: 'Muted text' },
  { key: 'text', fr: 'Texte principal', en: 'Primary text' },
];

export function AdminThemeAndLangTab({
  lang,
  theme,
  customLanguages,
  activeLangCode,
  onSelectLangCode,
  onRefresh,
}: Props) {
  const [draftTheme, setDraftTheme] = useState<Omit<SiteTheme, 'updatedAt'>>({
    presetId: theme.presetId,
    bg: theme.bg,
    surface: theme.surface,
    surfaceAlt: theme.surfaceAlt,
    border: theme.border,
    accent: theme.accent,
    muted: theme.muted,
    text: theme.text,
  });
  const [themeSaving, setThemeSaving] = useState(false);
  const [themeFeedback, setThemeFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [langCode, setLangCode] = useState('');
  const [langName, setLangName] = useState('');
  const [baseLang, setBaseLang] = useState<CoreLanguage>('fr');
  const [parsedJsonStr, setParsedJsonStr] = useState('');
  const [parsedKeyCount, setParsedKeyCount] = useState(0);
  const [langSaving, setLangSaving] = useState(false);
  const [langFeedback, setLangFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraftTheme({
      presetId: theme.presetId,
      bg: theme.bg,
      surface: theme.surface,
      surfaceAlt: theme.surfaceAlt,
      border: theme.border,
      accent: theme.accent,
      muted: theme.muted,
      text: theme.text,
    });
  }, [theme]);

  const handleSaveTheme = async (e: FormEvent) => {
    e.preventDefault();
    setThemeFeedback(null);

    for (const field of COLOR_FIELDS) {
      if (!isSafeHexColor(draftTheme[field.key])) {
        setThemeFeedback({
          kind: 'err',
          text:
            lang === 'fr'
              ? `Couleur invalide pour « ${field.fr} » (format attendu : #RRGGBB).`
              : `Invalid hex color for "${field.en}" (expected #RRGGBB).`,
        });
        return;
      }
    }

    setThemeSaving(true);
    try {
      await setDoc(doc(db, 'siteTheme', 'main'), {
        presetId: clampString(draftTheme.presetId || 'custom', 40),
        bg: draftTheme.bg.trim().toUpperCase(),
        surface: draftTheme.surface.trim().toUpperCase(),
        surfaceAlt: draftTheme.surfaceAlt.trim().toUpperCase(),
        border: draftTheme.border.trim().toUpperCase(),
        accent: draftTheme.accent.trim().toUpperCase(),
        muted: draftTheme.muted.trim().toUpperCase(),
        text: draftTheme.text.trim().toUpperCase(),
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
      setThemeFeedback({
        kind: 'ok',
        text:
          lang === 'fr'
            ? 'Palette de couleurs enregistrée et appliquée à tout le site.'
            : 'Color palette saved and applied site-wide.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteTheme/main');
    } finally {
      setThemeSaving(false);
    }
  };

  const handleResetTheme = async () => {
    setDraftTheme({
      presetId: DEFAULT_SITE_THEME.presetId,
      bg: DEFAULT_SITE_THEME.bg,
      surface: DEFAULT_SITE_THEME.surface,
      surfaceAlt: DEFAULT_SITE_THEME.surfaceAlt,
      border: DEFAULT_SITE_THEME.border,
      accent: DEFAULT_SITE_THEME.accent,
      muted: DEFAULT_SITE_THEME.muted,
      text: DEFAULT_SITE_THEME.text,
    });
    setThemeSaving(true);
    setThemeFeedback(null);
    try {
      await setDoc(doc(db, 'siteTheme', 'main'), {
        presetId: DEFAULT_SITE_THEME.presetId,
        bg: DEFAULT_SITE_THEME.bg,
        surface: DEFAULT_SITE_THEME.surface,
        surfaceAlt: DEFAULT_SITE_THEME.surfaceAlt,
        border: DEFAULT_SITE_THEME.border,
        accent: DEFAULT_SITE_THEME.accent,
        muted: DEFAULT_SITE_THEME.muted,
        text: DEFAULT_SITE_THEME.text,
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
      setThemeFeedback({
        kind: 'ok',
        text: lang === 'fr' ? 'Thème original restauré.' : 'Original theme restored.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteTheme/main');
    } finally {
      setThemeSaving(false);
    }
  };

  const triggerJsonDownload = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTemplate = (targetBase: CoreLanguage) => {
    const content = buildLanguageTemplate(targetBase);
    triggerJsonDownload(`modele-langue-${targetBase}.json`, content);
  };

  const handleUploadLanguageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setLangFeedback(null);
    if (!file) return;
    if (file.size > 100 * 1024) {
      setLangFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Fichier JSON trop volumineux (max 100 Ko).' : 'JSON file too large (max 100 KB).',
      });
      return;
    }
    try {
      const text = await file.text();
      const raw = JSON.parse(text) as Record<string, unknown>;
      const detectedBase: CoreLanguage = raw.baseLang === 'en' ? 'en' : baseLang;
      if (typeof raw.code === 'string' && !langCode) {
        setLangCode(normalizeLangCode(raw.code));
      }
      if (typeof raw.name === 'string' && !langName) {
        setLangName(clampString(raw.name, LIMITS.langName));
      }
      setBaseLang(detectedBase);

      const { sanitized, keyCount } = sanitizeLanguageOverrides(raw, detectedBase);
      const serialized = JSON.stringify(sanitized);
      if (keyCount === 0 || serialized.length > LIMITS.translationsJson) {
        setLangFeedback({
          kind: 'err',
          text:
            lang === 'fr'
              ? 'Aucune clé de traduction valide trouvée (utilisez le modèle JSON téléchargé).'
              : 'No valid translation keys found (use the downloaded JSON template).',
        });
        return;
      }
      setParsedJsonStr(serialized);
      setParsedKeyCount(keyCount);
      setLangFeedback({
        kind: 'ok',
        text:
          lang === 'fr'
            ? `Fichier validé : ${keyCount} libellés reconnus. Cliquez sur « Installer la langue ».`
            : `File validated: ${keyCount} labels matched. Click "Install language".`,
      });
    } catch {
      setLangFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Fichier JSON invalide.' : 'Invalid JSON file.',
      });
    }
  };

  const handleSaveLanguage = async (e: FormEvent) => {
    e.preventDefault();
    setLangFeedback(null);
    const code = normalizeLangCode(langCode);
    const name = clampString(langName, LIMITS.langName);

    if (!LANG_CODE_REGEX.test(code) || code === 'fr' || code === 'en') {
      setLangFeedback({
        kind: 'err',
        text:
          lang === 'fr'
            ? 'Code langue invalide (ex. ht, es, pt, de — différent de fr/en).'
            : 'Invalid language code (e.g. ht, es, pt, de — different from fr/en).',
      });
      return;
    }
    if (!name) {
      setLangFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Entrez le nom de la langue.' : 'Enter the language display name.',
      });
      return;
    }
    if (!parsedJsonStr || parsedJsonStr.length > LIMITS.translationsJson) {
      setLangFeedback({
        kind: 'err',
        text: lang === 'fr' ? 'Importez d’abord un fichier JSON valide.' : 'Upload a valid JSON file first.',
      });
      return;
    }

    setLangSaving(true);
    try {
      await setDoc(doc(db, 'siteLanguages', code), {
        code,
        name,
        baseLang,
        translationsJson: parsedJsonStr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLangCode('');
      setLangName('');
      setParsedJsonStr('');
      setParsedKeyCount(0);
      await onRefresh();
      setLangFeedback({
        kind: 'ok',
        text:
          lang === 'fr'
            ? `Langue « ${name} » installée ! Elle apparaît maintenant dans le sélecteur de langue.`
            : `Language "${name}" installed! It now appears in the navbar switcher.`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `siteLanguages/${code}`);
    } finally {
      setLangSaving(false);
    }
  };

  const handleDeleteLanguage = async (record: CustomLanguageRecord) => {
    try {
      await deleteDoc(doc(db, 'siteLanguages', record.code));
      if (activeLangCode === record.code) {
        onSelectLangCode('fr');
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `siteLanguages/${record.code}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Theme Colors Section */}
      <form
        onSubmit={handleSaveTheme}
        className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] inline-flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#8EB69B]" aria-hidden="true" />
              {lang === 'fr' ? 'Couleurs & Thème du site' : 'Site Colors & Theme'}
            </h2>
            <p className="text-xs text-[#8EB69B]">
              {lang === 'fr'
                ? 'Choisissez un thème prêt à l’emploi ou personnalisez chaque couleur. Le changement s’applique à tout le site.'
                : 'Pick a curated preset or adjust individual hex colors. Changes apply across the entire website.'}
            </p>
          </div>
          <button
            type="button"
            disabled={themeSaving}
            onClick={() => void handleResetTheme()}
            className="min-h-[38px] px-3.5 text-xs border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
          </button>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {THEME_PRESETS.map((preset) => {
            const active = draftTheme.presetId === preset.presetId;
            return (
              <button
                key={preset.presetId}
                type="button"
                onClick={() =>
                  setDraftTheme({
                    presetId: preset.presetId,
                    bg: preset.bg,
                    surface: preset.surface,
                    surfaceAlt: preset.surfaceAlt,
                    border: preset.border,
                    accent: preset.accent,
                    muted: preset.muted,
                    text: preset.text,
                  })
                }
                className={`p-3 rounded border text-left space-y-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#DAF1DE] bg-[#0B2B26]'
                    : 'border-[#163832] bg-[#0A0A0A]/60 hover:border-[#235347]'
                }`}
              >
                <div className="flex items-center gap-1">
                  {[preset.bg, preset.surface, preset.accent, preset.muted, preset.text].map(
                    (hex, idx) => (
                      <span
                        key={idx}
                        className="w-4 h-4 rounded-sm border border-white/15"
                        style={{ backgroundColor: hex }}
                      />
                    )
                  )}
                </div>
                <p className="text-xs font-medium text-[#DAF1DE] truncate">
                  {lang === 'fr' ? preset.labelFr : preset.labelEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Individual Color Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLOR_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-xs text-[#8EB69B]">
                {lang === 'fr' ? field.fr : field.en}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={isSafeHexColor(draftTheme[field.key]) ? draftTheme[field.key] : '#000000'}
                  onChange={(e) =>
                    setDraftTheme((prev) => ({
                      ...prev,
                      presetId: 'custom',
                      [field.key]: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-10 h-10 rounded border border-[#163832] bg-transparent cursor-pointer shrink-0"
                  aria-label={lang === 'fr' ? field.fr : field.en}
                />
                <input
                  type="text"
                  value={draftTheme[field.key]}
                  maxLength={7}
                  onChange={(e) =>
                    setDraftTheme((prev) => ({
                      ...prev,
                      presetId: 'custom',
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-xs font-mono text-[#DAF1DE] outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Live preview card */}
        <div
          className="p-5 rounded-md border flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: isSafeHexColor(draftTheme.surface) ? draftTheme.surface : '#051F20',
            borderColor: isSafeHexColor(draftTheme.border) ? draftTheme.border : '#163832',
          }}
        >
          <div className="space-y-1">
            <p
              className="font-display text-2xl font-semibold"
              style={{ color: isSafeHexColor(draftTheme.text) ? draftTheme.text : '#DAF1DE' }}
            >
              {lang === 'fr' ? 'Aperçu du thème' : 'Theme preview'}
            </p>
            <p
              className="text-xs"
              style={{ color: isSafeHexColor(draftTheme.muted) ? draftTheme.muted : '#8EB69B' }}
            >
              JeanBaptiste Mike Sam · Gonaïves, Haïti
            </p>
          </div>
          <span
            className="px-4 py-2 rounded text-xs font-medium"
            style={{
              backgroundColor: isSafeHexColor(draftTheme.accent) ? draftTheme.accent : '#235347',
              color: isSafeHexColor(draftTheme.text) ? draftTheme.text : '#DAF1DE',
            }}
          >
            {lang === 'fr' ? 'Bouton principal' : 'Primary button'}
          </span>
        </div>

        {themeFeedback && (
          <p
            role="status"
            className={`text-xs ${themeFeedback.kind === 'ok' ? 'text-[#8EB69B]' : 'text-red-300'}`}
          >
            {themeFeedback.text}
          </p>
        )}

        <button
          type="submit"
          disabled={themeSaving}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 rounded inline-flex items-center gap-2 cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {themeSaving
            ? '...'
            : lang === 'fr' ? 'Enregistrer les couleurs' : 'Save colors'}
        </button>
      </form>

      {/* Languages Download / Upload Section */}
      <div className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE] inline-flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#8EB69B]" aria-hidden="true" />
            {lang === 'fr' ? 'Langues (télécharger / importer)' : 'Languages (download / import)'}
          </h2>
          <p className="text-xs text-[#8EB69B]">
            {lang === 'fr'
              ? 'Téléchargez un modèle JSON, traduisez-le (ex. Kreyòl Ayisyen, Español, Português), puis importez-le pour l’ajouter au menu du site.'
              : 'Download a JSON template, translate it (e.g. Haitian Creole, Spanish, Portuguese), then upload it to add it to the site switcher.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleDownloadTemplate('fr')}
            className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'fr' ? 'Télécharger modèle FR (.json)' : 'Download FR template (.json)'}
          </button>
          <button
            type="button"
            onClick={() => handleDownloadTemplate('en')}
            className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'fr' ? 'Télécharger modèle EN (.json)' : 'Download EN template (.json)'}
          </button>
        </div>

        <form onSubmit={handleSaveLanguage} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Code (ex. ht, es)' : 'Code (e.g. ht, es)'}
            </label>
            <input
              type="text"
              value={langCode}
              onChange={(e) => setLangCode(e.target.value)}
              maxLength={LIMITS.langCodeMax}
              placeholder="ht"
              className="w-full min-h-[42px] px-3 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Nom affiché' : 'Display name'}
            </label>
            <input
              type="text"
              value={langName}
              onChange={(e) => setLangName(e.target.value)}
              maxLength={LIMITS.langName}
              placeholder="Kreyòl Ayisyen"
              className="w-full min-h-[42px] px-3 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Base de secours' : 'Fallback base'}
            </label>
            <select
              value={baseLang}
              onChange={(e) => setBaseLang(e.target.value === 'en' ? 'en' : 'fr')}
              className="w-full min-h-[42px] px-3 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
            >
              <option value="fr">Français (FR)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>
          <label className="min-h-[42px] px-4 py-2 text-xs font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            {parsedKeyCount > 0
              ? `${parsedKeyCount} clés`
              : lang === 'fr' ? 'Importer .json' : 'Upload .json'}
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => void handleUploadLanguageFile(e)}
            />
          </label>

          <div className="md:col-span-4 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={langSaving || !parsedJsonStr}
              className="min-h-[42px] px-5 py-2 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-50 rounded cursor-pointer"
            >
              {langSaving
                ? '...'
                : lang === 'fr' ? 'Installer la langue' : 'Install language'}
            </button>
            {langFeedback && (
              <p
                role="status"
                className={`text-xs ${langFeedback.kind === 'ok' ? 'text-[#8EB69B]' : 'text-red-300'}`}
              >
                {langFeedback.text}
              </p>
            )}
          </div>
        </form>

        {/* Installed custom languages */}
        <div className="space-y-3 pt-2 border-t border-[#163832]">
          <p className="text-xs font-medium text-[#8EB69B]">
            {lang === 'fr'
              ? `Langues installées (FR, EN${customLanguages.length ? `, ${customLanguages.map((c) => c.code.toUpperCase()).join(', ')}` : ''})`
              : `Installed languages (FR, EN${customLanguages.length ? `, ${customLanguages.map((c) => c.code.toUpperCase()).join(', ')}` : ''})`}
          </p>
          {customLanguages.length === 0 ? (
            <p className="text-xs text-[#8EB69B]/75">
              {lang === 'fr'
                ? 'Aucune langue supplémentaire installée pour le moment.'
                : 'No additional languages installed yet.'}
            </p>
          ) : (
            <div className="space-y-2">
              {customLanguages.map((cl) => (
                <div
                  key={cl.code}
                  className="p-3.5 rounded border border-[#163832] bg-[#0A0A0A]/60 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#DAF1DE]">
                      {cl.name}{' '}
                      <span className="text-xs text-[#8EB69B] uppercase">({cl.code})</span>
                    </p>
                    <p className="text-xs text-[#8EB69B]/80">
                      {lang === 'fr' ? `Base : ${cl.baseLang.toUpperCase()}` : `Fallback: ${cl.baseLang.toUpperCase()}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectLangCode(cl.code)}
                      className={`min-h-[34px] px-3 text-xs rounded border cursor-pointer ${
                        activeLangCode === cl.code
                          ? 'bg-[#235347] border-[#8EB69B] text-[#DAF1DE]'
                          : 'border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26]'
                      }`}
                    >
                      {activeLangCode === cl.code
                        ? lang === 'fr' ? 'Active' : 'Active'
                        : lang === 'fr' ? 'Activer' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        let parsedStrings: Record<string, unknown> = {};
                        try {
                          parsedStrings = JSON.parse(cl.translationsJson) as Record<string, unknown>;
                        } catch {
                          parsedStrings = {};
                        }
                        triggerJsonDownload(
                          `langue-${cl.code}.json`,
                          JSON.stringify(
                            {
                              code: cl.code,
                              name: cl.name,
                              baseLang: cl.baseLang,
                              strings: parsedStrings,
                            },
                            null,
                            2
                          )
                        );
                      }}
                      className="min-h-[34px] px-2.5 text-xs border border-[#163832] text-[#8EB69B] hover:text-[#DAF1DE] rounded cursor-pointer"
                      aria-label={`Download ${cl.name}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLanguage(cl)}
                      className="min-h-[34px] px-2.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                      aria-label={`Delete ${cl.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
