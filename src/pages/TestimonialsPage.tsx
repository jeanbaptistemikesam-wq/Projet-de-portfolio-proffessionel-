import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Check, MessageSquareHeart, Send, Star, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import {
  EmojiQuickPicker,
  StarRatingDisplay,
  StarRatingPicker,
} from '../components/EmojiCommentBox';
import { SHUTTER_EASE } from '../components/PhotoMotion';
import { db } from '../lib/firebase';
import { UI_TEXT } from '../lib/i18n';
import { clampString, LIMITS } from '../lib/validation';
import type { ClientReviewItem, Language, TestimonialItem } from '../types';

interface Props {
  lang: Language;
  testimonials: TestimonialItem[];
  clientReviews: ClientReviewItem[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}

function formatReviewDate(ts: { toDate?: () => Date } | null | undefined, lang: Language): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  return ts.toDate().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function TestimonialsPage({
  lang,
  testimonials,
  clientReviews,
  isAdmin,
  onRefresh,
}: Props) {
  const t = UI_TEXT[lang];
  const mountedAtRef = useRef<number>(Date.now());

  const [authorName, setAuthorName] = useState('');
  const [projectRef, setProjectRef] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const avgRating =
    clientReviews.length > 0
      ? clientReviews.reduce((acc, r) => acc + (r.rating || 0), 0) / clientReviews.length
      : 0;

  const appendEmoji = (emoji: string) => {
    setComment((prev) => {
      const next = prev ? `${prev}${emoji}` : emoji;
      return next.slice(0, LIMITS.reviewCommentMax);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    // Silent anti-spam guard
    if (honeypot.trim() !== '') return;
    if (Date.now() - mountedAtRef.current < 1200) {
      setError(
        lang === 'fr'
          ? 'Veuillez patienter un instant avant d’envoyer votre avis.'
          : 'Please wait a moment before submitting your review.'
      );
      return;
    }

    const cleanName = clampString(authorName, LIMITS.reviewAuthorMax);
    const cleanProject = clampString(projectRef, LIMITS.testimonialProject);
    const cleanComment = clampString(comment, LIMITS.reviewCommentMax);

    if (cleanName.length < LIMITS.reviewAuthorMin) {
      setError(
        lang === 'fr'
          ? 'Veuillez indiquer votre nom (2 caractères minimum).'
          : 'Please enter your name (at least 2 characters).'
      );
      return;
    }
    if (rating < 1 || rating > 5) {
      setError(
        lang === 'fr'
          ? 'Veuillez choisir une note d’appréciation de 1 à 5 étoiles.'
          : 'Please choose an appreciation rating from 1 to 5 stars.'
      );
      return;
    }
    if (cleanComment.length < LIMITS.reviewCommentMin) {
      setError(
        lang === 'fr'
          ? 'Votre message doit contenir au moins 5 caractères.'
          : 'Your message must be at least 5 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const reviewRef = doc(collection(db, 'clientReviews'));
      await setDoc(reviewRef, {
        authorName: cleanName,
        projectRef: cleanProject,
        rating: Math.round(rating),
        comment: cleanComment,
        language: lang,
        approved: true,
        createdAt: serverTimestamp(),
      });

      if (!isAdmin) {
        try {
          await setDoc(doc(collection(db, 'notifications')), {
            kind: 'client_review',
            galleryId: '',
            clientName: clampString(cleanName, LIMITS.clientName),
            photoTitle: cleanProject || (lang === 'fr' ? 'Témoignage client' : 'Client review'),
            detail: clampString(
              `${cleanName} (${rating}/5★) : ${cleanComment}`,
              LIMITS.notifDetail
            ),
            consentValue: '',
            isRead: false,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Notification failure should not block the saved review
        }
      }

      setAuthorName('');
      setProjectRef('');
      setRating(0);
      setComment('');
      setSuccess(true);
      await onRefresh();
    } catch {
      setError(
        lang === 'fr'
          ? 'Impossible d’enregistrer votre témoignage pour le moment.'
          : 'Unable to save your testimonial right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'clientReviews', id));
      await onRefresh();
    } catch {
      // Ignore unauthorized/transient errors
    }
  };

  const totalCount = testimonials.length + clientReviews.length;

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 md:py-20 space-y-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: SHUTTER_EASE }}
        className="border-b border-[#163832] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div className="space-y-3">
          <h1 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-[#DAF1DE]">
            {t.sections.testimonialsTitle}
          </h1>
          <p className="text-base text-[#8EB69B] max-w-2xl leading-relaxed">
            {lang === 'fr'
              ? 'Découvrez les retours de nos clients et partagez votre propre niveau d’appréciation avec un commentaire et des émojis.'
              : 'Read feedback from our clients and share your own appreciation rating with a comment and emojis.'}
          </p>
        </div>

        {clientReviews.length > 0 && (
          <div className="p-4 rounded-md border border-[#235347] bg-[#051F20] flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 text-[#DAF1DE]">
              <Star className="w-5 h-5 fill-[#DAF1DE]" aria-hidden="true" />
              <span className="font-display text-3xl font-bold tabular-nums leading-none">
                {avgRating.toFixed(1)}
              </span>
              <span className="text-xs text-[#8EB69B]">/5</span>
            </div>
            <div className="space-y-0.5 text-xs text-[#8EB69B]">
              <StarRatingDisplay value={avgRating} size="xs" />
              <p className="tabular-nums">
                {clientReviews.length}{' '}
                {lang === 'fr'
                  ? clientReviews.length > 1
                    ? 'avis clients'
                    : 'avis client'
                  : clientReviews.length > 1
                    ? 'client reviews'
                    : 'client review'}
              </p>
            </div>
          </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Submission Form */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05, ease: SHUTTER_EASE }}
          className="lg:col-span-5 lg:sticky lg:top-24"
        >
          <form
            onSubmit={handleSubmit}
            className="p-6 md:p-8 rounded-md bg-[#051F20] border border-[#235347] space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded border border-[#235347] bg-[#0B2B26] flex items-center justify-center text-[#8EB69B] shrink-0">
                <MessageSquareHeart className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
                  {lang === 'fr' ? 'Partager votre témoignage' : 'Share your testimonial'}
                </h2>
                <p className="text-xs text-[#8EB69B]">
                  {lang === 'fr'
                    ? 'Notez votre séance et laissez un mot avec vos émojis.'
                    : 'Rate your session and leave a note with emojis.'}
                </p>
              </div>
            </div>

            {/* Honeypot */}
            <input
              type="text"
              name="website_url"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="sr-only"
              aria-hidden="true"
            />

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#DAF1DE]">
                {lang === 'fr' ? 'Votre niveau d’appréciation *' : 'Your appreciation rating *'}
              </span>
              <StarRatingPicker value={rating} onChange={setRating} lang={lang} size="md" />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-author" className="block text-xs font-medium text-[#DAF1DE]">
                {lang === 'fr' ? 'Votre nom *' : 'Your name *'}
              </label>
              <input
                id="review-author"
                type="text"
                required
                minLength={LIMITS.reviewAuthorMin}
                maxLength={LIMITS.reviewAuthorMax}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={lang === 'fr' ? 'Ex. Marie-Claire' : 'E.g. Sarah'}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/45 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-project" className="block text-xs font-medium text-[#DAF1DE]">
                {lang === 'fr' ? 'Type de séance (optionnel)' : 'Session type (optional)'}
              </label>
              <input
                id="review-project"
                type="text"
                maxLength={LIMITS.testimonialProject}
                value={projectRef}
                onChange={(e) => setProjectRef(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Ex. Portrait studio, Mariage, Photo CV...'
                    : 'E.g. Studio portrait, Wedding, Headshot...'
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/45 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="review-comment" className="block text-xs font-medium text-[#DAF1DE]">
                {lang === 'fr' ? 'Votre témoignage *' : 'Your testimonial *'}
              </label>
              <EmojiQuickPicker onSelect={appendEmoji} lang={lang} />
              <textarea
                id="review-comment"
                rows={4}
                required
                minLength={LIMITS.reviewCommentMin}
                maxLength={LIMITS.reviewCommentMax}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Racontez votre expérience avec JeanBaptiste Mike Sam...'
                    : 'Share your experience with JeanBaptiste Mike Sam...'
                }
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] rounded text-sm text-[#DAF1DE] placeholder:text-[#8EB69B]/45 outline-none resize-y"
              />
              <p className="text-[11px] text-[#8EB69B]/70 text-right tabular-nums">
                {comment.length}/{LIMITS.reviewCommentMax}
              </p>
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-300 leading-relaxed">
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="text-xs text-[#8EB69B] inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {lang === 'fr'
                  ? 'Merci ! Votre témoignage est maintenant publié.'
                  : 'Thank you! Your testimonial is now live.'}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-3 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting
                ? lang === 'fr'
                  ? 'Publication...'
                  : 'Publishing...'
                : lang === 'fr'
                  ? 'Publier mon avis'
                  : 'Publish my review'}
            </button>
          </form>
        </motion.div>

        {/* Testimonials & Client Reviews List */}
        <div className="lg:col-span-7 space-y-6">
          {totalCount === 0 ? (
            <div className="p-10 md:p-14 rounded-md border border-dashed border-[#235347] bg-[#051F20]/40 text-center space-y-3">
              <Star className="w-7 h-7 text-[#8EB69B]/70 mx-auto" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
                {lang === 'fr' ? 'Soyez le premier à laisser un avis' : 'Be the first to leave a review'}
              </h2>
              <p className="text-sm text-[#8EB69B] max-w-md mx-auto leading-relaxed">
                {lang === 'fr'
                  ? 'Aucun témoignage n’est encore publié. Si vous avez déjà réalisé une séance avec Mike Sam, partagez votre expérience grâce au formulaire.'
                  : 'No testimonials have been published yet. If you have worked with Mike Sam, share your experience using the form.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {clientReviews.map((item, idx) => (
                <motion.blockquote
                  key={item.id}
                  initial={{ opacity: 0, y: 14, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25), ease: SHUTTER_EASE }}
                  className="p-6 md:p-7 rounded-md bg-[#051F20] border border-[#163832] flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <StarRatingDisplay value={item.rating} size="sm" />
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(item.id)}
                          aria-label={lang === 'fr' ? 'Supprimer cet avis' : 'Delete review'}
                          className="p-1.5 rounded text-red-300/80 hover:text-red-200 hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm md:text-base leading-relaxed text-[#DAF1DE]/92 whitespace-pre-wrap break-words">
                      {item.comment}
                    </p>
                  </div>
                  <footer className="border-t border-[#163832] pt-3.5 flex items-end justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-medium text-[#DAF1DE] truncate">{item.authorName}</p>
                      {item.projectRef && (
                        <p className="text-xs text-[#8EB69B] truncate">{item.projectRef}</p>
                      )}
                    </div>
                    {item.createdAt && (
                      <span className="text-[11px] text-[#8EB69B]/75 shrink-0">
                        {formatReviewDate(item.createdAt, lang)}
                      </span>
                    )}
                  </footer>
                </motion.blockquote>
              ))}

              {testimonials.map((item, idx) => (
                <motion.blockquote
                  key={item.id}
                  initial={{ opacity: 0, y: 14, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25), ease: SHUTTER_EASE }}
                  className="p-6 md:p-7 rounded-md bg-[#051F20] border border-[#235347] flex flex-col justify-between gap-6"
                >
                  <p className="text-sm md:text-base leading-relaxed text-[#DAF1DE]/92">
                    « {lang === 'fr' ? item.quoteFr : item.quoteEn} »
                  </p>
                  <footer className="border-t border-[#163832] pt-3.5 space-y-0.5">
                    <p className="text-sm font-medium text-[#DAF1DE]">{item.authorName}</p>
                    <p className="text-xs text-[#8EB69B]">
                      {[lang === 'fr' ? item.roleFr : item.roleEn, item.projectRef]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </footer>
                </motion.blockquote>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
