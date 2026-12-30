import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, Copy, FileText, Mail, Reply, Send, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { destroyCloudinaryAsset, uploadSignedToCloudinary } from '../../lib/cloudinary';
import { IDENTITY } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  clampString,
  EMAIL_REGEX,
  isSafeAssetUrl,
  isSafeHttpsUrl,
  LIMITS,
  optimizeCloudinaryUrl,
} from '../../lib/validation';
import type { ContactMessage, Language, MessageReply, SiteProfile } from '../../types';

/* -------------------- Portrait, CV & Bio Tab -------------------- */
export function AdminProfileTab({
  lang,
  profile,
  cloudinaryConfigured,
  onRefresh,
}: {
  lang: Language;
  profile: SiteProfile | null;
  cloudinaryConfigured: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [portraitUrl, setPortraitUrl] = useState(profile?.portraitUrl || '');
  const [portraitPublicId, setPortraitPublicId] = useState(profile?.portraitPublicId || '');
  const [cvUrl, setCvUrl] = useState(profile?.cvUrl || '');
  const [cvPublicId, setCvPublicId] = useState(profile?.cvPublicId || '');
  const [cvFileName, setCvFileName] = useState(profile?.cvFileName || '');
  const [bioFr, setBioFr] = useState(profile?.bioFr || IDENTITY.bioFr);
  const [bioEn, setBioEn] = useState(profile?.bioEn || IDENTITY.bioEn);
  const [availabilityFr, setAvailabilityFr] = useState(profile?.availabilityFr || '');
  const [availabilityEn, setAvailabilityEn] = useState(profile?.availabilityEn || '');
  const [uploading, setUploading] = useState<'portrait' | 'cv' | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setPortraitUrl(profile?.portraitUrl || '');
    setPortraitPublicId(profile?.portraitPublicId || '');
    setCvUrl(profile?.cvUrl || '');
    setCvPublicId(profile?.cvPublicId || '');
    setCvFileName(profile?.cvFileName || '');
    setBioFr(profile?.bioFr || IDENTITY.bioFr);
    setBioEn(profile?.bioEn || IDENTITY.bioEn);
    setAvailabilityFr(profile?.availabilityFr || '');
    setAvailabilityEn(profile?.availabilityEn || '');
  }, [profile]);

  const handlePortraitUpload = async (file: File | null) => {
    if (!file) return;
    setUploading('portrait');
    setStatus('');
    try {
      const res = await uploadSignedToCloudinary(file, 'portrait', 'image');
      setPortraitUrl(res.secureUrl);
      setPortraitPublicId(res.publicId);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleCvUpload = async (file: File | null) => {
    if (!file) return;
    setUploading('cv');
    setStatus('');
    try {
      const res = await uploadSignedToCloudinary(file, 'cv', 'raw');
      setCvUrl(res.secureUrl);
      setCvPublicId(res.publicId);
      setCvFileName(file.name.slice(0, LIMITS.fileName));
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('');
    if (!isSafeAssetUrl(portraitUrl, true) || !isSafeHttpsUrl(cvUrl, true)) {
      setStatus(
        lang === 'fr'
          ? 'Le portrait doit être une URL https:// ou /assets/... et le CV une URL https://.'
          : 'Portrait must be an https:// or /assets/... URL and CV must be https://.'
      );
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'siteProfile', 'main'), {
        portraitUrl: clampString(portraitUrl, LIMITS.photoUrl),
        portraitPublicId: clampString(portraitPublicId, LIMITS.publicId),
        cvUrl: clampString(cvUrl, LIMITS.photoUrl),
        cvPublicId: clampString(cvPublicId, LIMITS.publicId),
        cvFileName: clampString(cvFileName, LIMITS.fileName),
        bioFr: clampString(bioFr, LIMITS.bio),
        bioEn: clampString(bioEn, LIMITS.bio),
        availabilityFr: clampString(availabilityFr, LIMITS.availability),
        availabilityEn: clampString(availabilityEn, LIMITS.availability),
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
      setStatus(lang === 'fr' ? 'Profil mis à jour.' : 'Profile updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteProfile/main');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#163832] space-y-8"
    >
      {status && (
        <div role="status" className="p-3 rounded border border-[#235347] bg-[#0B2B26] text-sm text-[#DAF1DE]">
          {status}
        </div>
      )}

      {/* Portrait Section */}
      <div className="space-y-4 border-b border-[#163832] pb-8">
        <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
          {lang === 'fr' ? 'Portrait officiel (Accueil)' : 'Official portrait (Home)'}
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <label className="min-h-[42px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] rounded inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            {uploading === 'portrait'
              ? '...'
              : lang === 'fr' ? 'Envoyer un portrait' : 'Upload portrait'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void handlePortraitUpload(e.target.files?.[0] || null)}
            />
          </label>
          {portraitUrl && (
            <button
              type="button"
              onClick={() => {
                if (portraitPublicId && cloudinaryConfigured) {
                  void destroyCloudinaryAsset(portraitPublicId, 'image');
                }
                setPortraitUrl('');
                setPortraitPublicId('');
              }}
              className="text-xs text-red-300 hover:underline cursor-pointer"
            >
              {lang === 'fr' ? 'Retirer le portrait' : 'Remove portrait'}
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="profile-portrait-url" className="block text-xs text-[#8EB69B]">
            {lang === 'fr'
              ? 'Ou saisir manuellement une URL HTTPS de portrait'
              : 'Or enter a portrait HTTPS URL manually'}
          </label>
          <input
            id="profile-portrait-url"
            type="text"
            maxLength={LIMITS.photoUrl}
            placeholder="https://res.cloudinary.com/.../portrait.jpg ou /assets/..."
            value={portraitUrl}
            onChange={(e) => {
              setPortraitUrl(e.target.value);
              setPortraitPublicId('');
            }}
            className="w-full min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
          />
        </div>
        {portraitUrl && isSafeAssetUrl(portraitUrl) && (
          <img
            src={optimizeCloudinaryUrl(portraitUrl, 400)}
            alt="Portrait"
            referrerPolicy="no-referrer"
            className="w-36 aspect-[4/5] object-cover object-top rounded border border-[#163832]"
          />
        )}
      </div>

      {/* CV Section */}
      <div className="space-y-4 border-b border-[#163832] pb-8">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
            {lang === 'fr' ? 'CV téléchargeable (PDF)' : 'Downloadable CV (PDF)'}
          </h2>
          <p className="text-xs text-[#8EB69B]">
            {lang === 'fr'
              ? 'Le bouton de téléchargement du CV reste masqué tant qu’aucun fichier n’est renseigné.'
              : 'The CV download button stays hidden until a file URL is saved.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="min-h-[42px] px-4 py-2 text-sm font-medium bg-[#235347] text-[#DAF1DE] rounded inline-flex items-center gap-2 cursor-pointer">
            <FileText className="w-4 h-4" />
            {uploading === 'cv' ? '...' : lang === 'fr' ? 'Envoyer un PDF' : 'Upload PDF'}
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => void handleCvUpload(e.target.files?.[0] || null)}
            />
          </label>
          {cvUrl && (
            <div className="flex items-center gap-3 text-xs text-[#DAF1DE]">
              <span>{cvFileName || 'CV.pdf'}</span>
              <button
                type="button"
                onClick={() => {
                  if (cvPublicId && cloudinaryConfigured) {
                    void destroyCloudinaryAsset(cvPublicId, 'raw');
                  }
                  setCvUrl('');
                  setCvPublicId('');
                  setCvFileName('');
                }}
                className="text-red-300 hover:underline cursor-pointer"
              >
                {lang === 'fr' ? 'Supprimer' : 'Remove'}
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-cv-url" className="block text-xs text-[#8EB69B]">
              {lang === 'fr'
                ? 'Ou saisir manuellement l’URL HTTPS du CV (PDF)'
                : 'Or enter the CV PDF HTTPS URL manually'}
            </label>
            <input
              id="profile-cv-url"
              type="url"
              maxLength={LIMITS.photoUrl}
              placeholder="https://.../cv-jeanbaptiste-mike-sam.pdf"
              value={cvUrl}
              onChange={(e) => {
                setCvUrl(e.target.value);
                setCvPublicId('');
              }}
              className="w-full min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="profile-cv-name" className="block text-xs text-[#8EB69B]">
              {lang === 'fr' ? 'Nom du fichier affiché' : 'Displayed file name'}
            </label>
            <input
              id="profile-cv-name"
              type="text"
              maxLength={LIMITS.fileName}
              placeholder="CV-JeanBaptiste-Mike-Sam.pdf"
              value={cvFileName}
              onChange={(e) => setCvFileName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Bio & Availability */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs text-[#8EB69B]">Biographie (FR)</label>
          <textarea
            rows={4}
            maxLength={LIMITS.bio}
            value={bioFr}
            onChange={(e) => setBioFr(e.target.value)}
            className="w-full px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-[#8EB69B]">Biography (EN)</label>
          <textarea
            rows={4}
            maxLength={LIMITS.bio}
            value={bioEn}
            onChange={(e) => setBioEn(e.target.value)}
            className="w-full px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
          />
        </div>
        <input
          type="text"
          maxLength={LIMITS.availability}
          placeholder="Disponibilité (FR, optionnel)"
          value={availabilityFr}
          onChange={(e) => setAvailabilityFr(e.target.value)}
          className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
        />
        <input
          type="text"
          maxLength={LIMITS.availability}
          placeholder="Availability (EN, optional)"
          value={availabilityEn}
          onChange={(e) => setAvailabilityEn(e.target.value)}
          className="min-h-[42px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] rounded text-sm text-[#DAF1DE]"
        />
      </div>

      <button
        type="submit"
        disabled={saving || uploading !== null}
        className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] rounded cursor-pointer"
      >
        {saving
          ? lang === 'fr' ? 'Enregistrement...' : 'Saving...'
          : lang === 'fr' ? 'Enregistrer le profil' : 'Save profile'}
      </button>
    </form>
  );
}

/* -------------------- Messages Inbox Tab -------------------- */
export function AdminMessagesTab({
  lang,
  messages,
  onRefresh,
}: {
  lang: Language;
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
}) {
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replySaving, setReplySaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [repliesByMsg, setRepliesByMsg] = useState<Record<string, MessageReply[]>>({});
  const [statusByMsg, setStatusByMsg] = useState<Record<string, string>>({});

  const loadReplies = async (msgId: string) => {
    try {
      const snap = await getDocs(
        query(collection(db, 'messages', msgId, 'replies'), orderBy('sentAt', 'desc'), limit(20))
      );
      setRepliesByMsg((prev) => ({
        ...prev,
        [msgId]: snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MessageReply, 'id'>),
        })),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `messages/${msgId}/replies`);
    }
  };

  const handleOpenReply = (msg: ContactMessage) => {
    if (replyOpenId === msg.id) {
      setReplyOpenId(null);
      return;
    }
    setReplyOpenId(msg.id);
    setReplySubject(`Re: ${msg.subject}`.slice(0, LIMITS.replySubject));
    setReplyBody('');
    if (!repliesByMsg[msg.id]) {
      void loadReplies(msg.id);
    }
  };

  const handleSaveReply = async (e: FormEvent, msg: ContactMessage) => {
    e.preventDefault();
    const bodyClean = clampString(replyBody, LIMITS.replyBody);
    const subjectClean = clampString(replySubject, LIMITS.replySubject);
    if (!bodyClean) return;

    setReplySaving(true);
    setStatusByMsg((prev) => ({ ...prev, [msg.id]: '' }));
    try {
      const ref = doc(collection(db, 'messages', msg.id, 'replies'));
      await setDoc(ref, {
        subject: subjectClean,
        body: bodyClean,
        sentAt: serverTimestamp(),
      });
      if (!msg.isRead) {
        await updateDoc(doc(db, 'messages', msg.id), { isRead: true });
      }
      setReplyBody('');
      await Promise.all([loadReplies(msg.id), onRefresh()]);
      setStatusByMsg((prev) => ({
        ...prev,
        [msg.id]:
          lang === 'fr'
            ? 'Réponse enregistrée. Cliquez sur « Ouvrir dans mon e-mail » pour l’envoyer directement au client.'
            : 'Reply saved. Click "Open in email" to send it directly to the client.',
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `messages/${msg.id}/replies`);
    } finally {
      setReplySaving(false);
    }
  };

  const handleCopyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleToggleRead = async (msg: ContactMessage) => {
    try {
      await updateDoc(doc(db, 'messages', msg.id), {
        isRead: !msg.isRead,
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${msg.id}`);
    }
  };

  const handleDelete = async (msg: ContactMessage) => {
    try {
      await deleteDoc(doc(db, 'messages', msg.id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `messages/${msg.id}`);
    }
  };

  const buildMailtoHref = (email: string, subject: string, body: string) => {
    if (!EMAIL_REGEX.test(email.trim())) return '#';
    const params = new URLSearchParams();
    if (subject.trim()) params.set('subject', subject.trim());
    if (body.trim()) params.set('body', body.trim());
    const qs = params.toString();
    return `mailto:${encodeURIComponent(email.trim())}${qs ? `?${qs}` : ''}`;
  };

  if (messages.length === 0) {
    return (
      <div className="p-8 rounded-md bg-[#051F20] border border-[#163832] text-sm text-[#8EB69B]">
        {lang === 'fr' ? 'Aucun message reçu pour le moment.' : 'No contact messages received yet.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((msg) => {
        const dateStr =
          msg.createdAt && typeof msg.createdAt.toDate === 'function'
            ? msg.createdAt.toDate().toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')
            : '';
        const isOpen = replyOpenId === msg.id;
        const msgReplies = repliesByMsg[msg.id] || [];
        return (
          <article
            key={msg.id}
            className={`p-6 rounded-md border space-y-4 ${
              msg.isRead
                ? 'bg-[#051F20]/60 border-[#163832]'
                : 'bg-[#0B2B26] border-[#235347]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-semibold text-[#DAF1DE]">
                  {msg.subject}
                </h3>
                <p className="text-xs text-[#8EB69B]">
                  {msg.name} ·{' '}
                  <a
                    href={buildMailtoHref(msg.email, `Re: ${msg.subject}`, '')}
                    className="underline hover:text-[#DAF1DE]"
                  >
                    {msg.email}
                  </a>
                  {msg.serviceName ? ` · ${msg.serviceName}` : ''}
                  {dateStr ? ` · ${dateStr}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenReply(msg)}
                  className="min-h-[36px] px-3 text-xs font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] rounded inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                  {lang === 'fr' ? 'Répondre' : 'Reply'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleRead(msg)}
                  className="min-h-[36px] px-3 text-xs border border-[#235347] text-[#DAF1DE] hover:bg-[#163832] rounded inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {msg.isRead
                    ? lang === 'fr' ? 'Marquer non lu' : 'Mark unread'
                    : lang === 'fr' ? 'Marquer lu' : 'Mark read'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(msg)}
                  className="min-h-[36px] px-2.5 text-red-300 hover:bg-red-950/40 rounded cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-sm text-[#DAF1DE]/90 leading-relaxed whitespace-pre-line">
              {msg.body}
            </p>

            {isOpen && (
              <div className="pt-4 border-t border-[#163832] space-y-4">
                <form onSubmit={(e) => void handleSaveReply(e, msg)} className="space-y-3">
                  <input
                    type="text"
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    maxLength={LIMITS.replySubject}
                    placeholder={lang === 'fr' ? 'Objet de la réponse' : 'Reply subject'}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
                  />
                  <textarea
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    maxLength={LIMITS.replyBody}
                    required
                    placeholder={
                      lang === 'fr'
                        ? `Bonjour ${msg.name}, merci pour votre message...`
                        : `Hello ${msg.name}, thank you for your message...`
                    }
                    className="w-full px-3.5 py-2 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={replySaving || !replyBody.trim()}
                      className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-50 rounded inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      {replySaving
                        ? '...'
                        : lang === 'fr' ? 'Enregistrer la réponse' : 'Save reply'}
                    </button>
                    <a
                      href={buildMailtoHref(msg.email, replySubject, replyBody)}
                      className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#163832] rounded inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'fr' ? 'Ouvrir dans mon e-mail' : 'Open in email'}
                    </a>
                    {replyBody.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleCopyReply(msg.id, replyBody)}
                        className="min-h-[40px] px-3 py-2 text-xs border border-[#163832] text-[#8EB69B] hover:text-[#DAF1DE] rounded inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        {copiedId === msg.id
                          ? lang === 'fr' ? 'Copié' : 'Copied'
                          : lang === 'fr' ? 'Copier' : 'Copy'}
                      </button>
                    )}
                  </div>
                  {statusByMsg[msg.id] && (
                    <p role="status" className="text-xs text-[#8EB69B]">
                      {statusByMsg[msg.id]}
                    </p>
                  )}
                </form>

                {msgReplies.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-medium text-[#8EB69B]">
                      {lang === 'fr'
                        ? `Réponses enregistrées (${msgReplies.length})`
                        : `Saved replies (${msgReplies.length})`}
                    </p>
                    {msgReplies.map((r) => (
                      <div
                        key={r.id}
                        className="p-3.5 rounded bg-[#0A0A0A]/60 border border-[#163832] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[#8EB69B]">
                          <span className="truncate font-medium text-[#DAF1DE]">{r.subject}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={buildMailtoHref(msg.email, r.subject, r.body)}
                              className="hover:text-[#DAF1DE] inline-flex items-center gap-1"
                            >
                              <Mail className="w-3 h-3" />
                              {lang === 'fr' ? 'Envoyer' : 'Send'}
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleCopyReply(r.id, r.body)}
                              className="hover:text-[#DAF1DE] cursor-pointer"
                            >
                              {copiedId === r.id ? 'OK' : lang === 'fr' ? 'Copier' : 'Copy'}
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[#DAF1DE]/85 whitespace-pre-line">{r.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
