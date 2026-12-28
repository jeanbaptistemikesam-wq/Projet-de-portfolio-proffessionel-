import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApertureIrisMark, SHUTTER_EASE, ViewfinderFrame } from '../components/PhotoMotion';
import { IDENTITY } from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UI_TEXT } from '../lib/i18n';
import { clampString, EMAIL_REGEX, LIMITS } from '../lib/validation';
import type { Language, ServiceItem } from '../types';

interface Props {
  lang: Language;
  services: ServiceItem[];
  preselectedService: string;
  prefilledPromo?: string;
}

const LAST_SUBMIT_KEY = 'jm_contact_last_submit';
const COOLDOWN_MS = 20_000;
const MIN_DWELL_MS = 2_000;

export function ContactPage({ lang, services, preselectedService, prefilledPromo = '' }: Props) {
  const t = UI_TEXT[lang];
  const formLoadedAtRef = useRef<number>(Date.now());

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [serviceName, setServiceName] = useState(preselectedService || '');
  const [body, setBody] = useState('');
  // Anti-spam honeypot field (must stay empty for humans)
  const [websiteTrap, setWebsiteTrap] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (preselectedService) {
      setServiceName(preselectedService);
      if (!subject) {
        setSubject(
          lang === 'fr'
            ? `Demande de devis — ${preselectedService}`
            : `Quote inquiry — ${preselectedService}`
        );
      }
    }
  }, [lang, preselectedService]);

  useEffect(() => {
    if (!prefilledPromo) return;
    setSubject((prev) =>
      prev.includes(prefilledPromo)
        ? prev
        : lang === 'fr'
          ? `Demande de devis (Code ${prefilledPromo})`
          : `Quote inquiry (Code ${prefilledPromo})`
    );
    setBody((prev) =>
      prev.includes(prefilledPromo)
        ? prev
        : `${lang === 'fr' ? 'Bonjour, j’ai gagné le code promo' : 'Hello, I earned promo code'} ${prefilledPromo}. ${prev}`.trim()
    );
  }, [lang, prefilledPromo]);

  const validate = () => {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedBody = body.trim();

    if (trimmedName.length < LIMITS.msgNameMin || trimmedName.length > LIMITS.msgNameMax) {
      errors.name =
        lang === 'fr'
          ? `Le nom doit contenir entre ${LIMITS.msgNameMin} et ${LIMITS.msgNameMax} caractères.`
          : `Name must be between ${LIMITS.msgNameMin} and ${LIMITS.msgNameMax} characters.`;
    }
    if (
      trimmedEmail.length < LIMITS.msgEmailMin ||
      trimmedEmail.length > LIMITS.msgEmailMax ||
      !EMAIL_REGEX.test(trimmedEmail)
    ) {
      errors.email =
        lang === 'fr' ? 'Adresse e-mail invalide.' : 'Please enter a valid email address.';
    }
    if (
      trimmedSubject.length < LIMITS.msgSubjectMin ||
      trimmedSubject.length > LIMITS.msgSubjectMax
    ) {
      errors.subject =
        lang === 'fr'
          ? `Le sujet doit contenir entre ${LIMITS.msgSubjectMin} et ${LIMITS.msgSubjectMax} caractères.`
          : `Subject must be between ${LIMITS.msgSubjectMin} and ${LIMITS.msgSubjectMax} characters.`;
    }
    if (trimmedBody.length < LIMITS.msgBodyMin || trimmedBody.length > LIMITS.msgBodyMax) {
      errors.body =
        lang === 'fr'
          ? `Le message doit contenir entre ${LIMITS.msgBodyMin} et ${LIMITS.msgBodyMax} caractères.`
          : `Message must be between ${LIMITS.msgBodyMin} and ${LIMITS.msgBodyMax} characters.`;
    }

    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setConfirmed(false);

    // Silent drop if honeypot was filled by automated bots
    if (websiteTrap.trim().length > 0) {
      return;
    }

    // Human dwell check
    if (Date.now() - formLoadedAtRef.current < MIN_DWELL_MS) {
      setFormError(t.contactForm.errorTooFast);
      return;
    }

    // Client cooldown check to discourage double-submit spam
    try {
      const last = Number(localStorage.getItem(LAST_SUBMIT_KEY) || '0');
      if (Date.now() - last < COOLDOWN_MS) {
        setFormError(t.contactForm.errorCooldown);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError(t.contactForm.errorValidation);
      return;
    }

    setSubmitting(true);
    try {
      const messageRef = doc(collection(db, 'messages'));
      const payload = {
        name: clampString(name, LIMITS.msgNameMax),
        email: clampString(email, LIMITS.msgEmailMax),
        subject: clampString(subject, LIMITS.msgSubjectMax),
        serviceName: clampString(serviceName, LIMITS.msgServiceMax),
        body: clampString(body, LIMITS.msgBodyMax),
        language: lang,
        isRead: false,
        createdAt: serverTimestamp(),
      };

      // Write strictly to Firestore and wait for server confirmation before showing success
      await setDoc(messageRef, payload);

      try {
        localStorage.setItem(LAST_SUBMIT_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      setConfirmed(true);
      setName('');
      setEmail('');
      setSubject('');
      setServiceName('');
      setBody('');
      setFieldErrors({});
      formLoadedAtRef.current = Date.now();
    } catch (err) {
      console.error('Contact submission failed:', err);
      setConfirmed(false);
      setFormError(t.contactForm.errorGeneric);
      try {
        handleFirestoreError(err, OperationType.CREATE, 'messages');
      } catch {
        // Error already logged cleanly with structured context; keep user-facing message friendly
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 flex items-end justify-between gap-4"
      >
        <div className="space-y-3">
          <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
            {t.sections.contactTitle}
          </h1>
          <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
            {t.sections.contactSubtitle}
          </p>
        </div>
        <ApertureIrisMark className="w-12 h-12 hidden sm:inline-flex" />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {confirmed ? (
              <motion.div
                key="contact-confirmed"
                role="status"
                initial={{ opacity: 0, scale: 0.96, clipPath: 'inset(4% 4% 4% 4% round 6px)' }}
                animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 6px)' }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.45, ease: SHUTTER_EASE }}
              >
                <ViewfinderFrame
                  className="p-8 rounded-md bg-[#051F20] border border-[#235347] space-y-4"
                  accentClass="border-[#8EB69B]/80"
                  onHoverTighten={false}
                >
                  <div className="flex items-center gap-3 text-[#8EB69B]">
                    <motion.span
                      initial={{ scale: 0.5, rotate: -25, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.1 }}
                      className="inline-flex"
                    >
                      <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                    </motion.span>
                    <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
                      {t.contactForm.successTitle}
                    </h2>
                  </div>
                  <p className="text-sm text-[#DAF1DE]/85 leading-relaxed">
                    {t.contactForm.successBody}
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfirmed(false)}
                    className="min-h-[40px] px-4 py-2 text-sm font-medium border border-[#235347] text-[#DAF1DE] hover:bg-[#0B2B26] rounded transition-colors cursor-pointer"
                  >
                    {lang === 'fr' ? 'Envoyer un autre message' : 'Send another message'}
                  </button>
                </ViewfinderFrame>
              </motion.div>
            ) : (
              <motion.form
                key="contact-form"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: SHUTTER_EASE }}
                onSubmit={handleSubmit}
                noValidate
                className="space-y-6"
              >
              {/* Invisible anti-spam honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-4 rounded border border-red-400/40 bg-red-950/30 text-sm text-red-200"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#DAF1DE]">
                    {t.contactForm.nameLabel} *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={LIMITS.msgNameMax}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.contactForm.namePlaceholder}
                    aria-invalid={Boolean(fieldErrors.name)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[#051F20] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/55 outline-none transition-colors"
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-red-300">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#DAF1DE]">
                    {t.contactForm.emailLabel} *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={LIMITS.msgEmailMax}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.contactForm.emailPlaceholder}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[#051F20] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/55 outline-none transition-colors"
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-red-300">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor="contact-subject" className="block text-sm font-medium text-[#DAF1DE]">
                    {t.contactForm.subjectLabel} *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={LIMITS.msgSubjectMax}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t.contactForm.subjectPlaceholder}
                    aria-invalid={Boolean(fieldErrors.subject)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[#051F20] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/55 outline-none transition-colors"
                  />
                  {fieldErrors.subject && (
                    <p className="text-xs text-red-300">{fieldErrors.subject}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-service" className="block text-sm font-medium text-[#DAF1DE]">
                    {t.contactForm.serviceLabel}
                  </label>
                  <select
                    id="contact-service"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[#051F20] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] outline-none transition-colors"
                  >
                    <option value="">{t.contactForm.serviceNone}</option>
                    {services.map((s) => {
                      const label = lang === 'fr' ? s.titleFr : s.titleEn;
                      return (
                        <option key={s.id} value={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="contact-body" className="block text-sm font-medium text-[#DAF1DE]">
                    {t.contactForm.messageLabel} *
                  </label>
                  <span className="text-xs text-[#8EB69B] tabular-nums">
                    {body.length} / {LIMITS.msgBodyMax}
                  </span>
                </div>
                <textarea
                  id="contact-body"
                  rows={6}
                  required
                  maxLength={LIMITS.msgBodyMax}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={t.contactForm.messagePlaceholder}
                  aria-invalid={Boolean(fieldErrors.body)}
                  className="w-full px-4 py-3 bg-[#051F20] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/55 outline-none transition-colors resize-y"
                />
                {fieldErrors.body && <p className="text-xs text-red-300">{fieldErrors.body}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] px-7 py-3 text-sm font-medium bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 rounded transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? t.contactForm.sending : t.contactForm.submit}
              </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: SHUTTER_EASE }}
          className="lg:col-span-5"
        >
          <ViewfinderFrame
            className="rounded-md bg-[#051F20] border border-[#163832]"
            accentClass="border-[#8EB69B]/60"
          >
            <aside className="p-8 space-y-8">
              <h2 className="font-display text-3xl font-semibold text-[#DAF1DE]">
                {t.contactForm.directDetails}
              </h2>

          <div className="space-y-5 text-sm">
            <div className="space-y-1 border-b border-[#163832] pb-4">
              <p className="text-xs text-[#8EB69B]">{t.contactForm.emailLabelDirect}</p>
              <a
                href={`mailto:${IDENTITY.email}`}
                className="text-[#DAF1DE] hover:text-[#8EB69B] transition-colors break-all"
              >
                {IDENTITY.email}
              </a>
            </div>
            <div className="space-y-1 border-b border-[#163832] pb-4">
              <p className="text-xs text-[#8EB69B]">{t.contactForm.phoneLabelDirect}</p>
              <a
                href={IDENTITY.phoneHref}
                className="text-[#DAF1DE] hover:text-[#8EB69B] transition-colors tabular-nums"
              >
                {IDENTITY.phoneDisplay}
              </a>
            </div>
            <div className="space-y-1 border-b border-[#163832] pb-4">
              <p className="text-xs text-[#8EB69B]">{t.contactForm.locationLabelDirect}</p>
              <p className="text-[#DAF1DE]">
                {lang === 'fr' ? IDENTITY.locationFr : IDENTITY.locationEn}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-[#8EB69B]">{t.contactForm.socialLabelDirect}</p>
              <div className="flex flex-col gap-2">
                <a
                  href={IDENTITY.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#DAF1DE] hover:text-[#8EB69B] transition-colors"
                >
                  Instagram — {IDENTITY.instagramHandle}
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={IDENTITY.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#DAF1DE] hover:text-[#8EB69B] transition-colors"
                >
                  Facebook — {IDENTITY.facebookName}
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
            </aside>
          </ViewfinderFrame>
        </motion.div>
      </div>
    </section>
  );
}
