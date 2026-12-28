import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, MessageSquareHeart, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { CATEGORY_LABELS, UI_TEXT } from '../lib/i18n';
import { clampString, LIMITS, optimizeCloudinaryUrl } from '../lib/validation';
import type { Language, PhotoCommentItem, PhotoItem } from '../types';
import { EmojiCommentBox } from './EmojiCommentBox';
import { NextPhotoFingerCue, SHUTTER_EASE } from './PhotoMotion';

interface Props {
  photos: PhotoItem[];
  index: number;
  lang: Language;
  isAdmin?: boolean;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

const lightboxSlideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 58 : -58,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -58 : 58,
    opacity: 0,
    scale: 0.985,
  }),
};

export function LightboxModal({
  photos,
  index,
  lang,
  isAdmin = false,
  onClose,
  onChangeIndex,
}: Props) {
  const photo = photos[index];
  const t = UI_TEXT[lang].lightbox;
  const [direction, setDirection] = useState(1);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PhotoCommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState('');

  const loadComments = useCallback(async (photoId: string) => {
    setLoadingComments(true);
    setCommentError('');
    try {
      const snap = await getDocs(
        query(collection(db, 'publicPhotoComments'), where('photoId', '==', photoId), limit(50))
      );
      const list = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PhotoCommentItem, 'id'>),
        }))
        .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
      setComments(list);
    } catch {
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  }, []);

  useEffect(() => {
    if (!photo) return;
    void loadComments(photo.id);
  }, [photo, loadComments]);

  const goNext = () => {
    if (photos.length <= 1) return;
    setDirection(1);
    onChangeIndex((index + 1) % photos.length);
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    setDirection(-1);
    onChangeIndex((index - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === 'Escape') {
        if (commentsOpen) setCommentsOpen(false);
        else onClose();
      }
      if (inInput) return;
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setDirection(1);
        onChangeIndex((index + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setDirection(-1);
        onChangeIndex((index - 1 + photos.length) % photos.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [index, onChangeIndex, onClose, photos.length, commentsOpen]);

  if (!photo) return null;

  const title = lang === 'fr' ? photo.titleFr : photo.titleEn;
  const description = lang === 'fr' ? photo.descriptionFr : photo.descriptionEn;
  const location = lang === 'fr' ? photo.locationFr : photo.locationEn;

  const handleSubmitComment = async (payload: {
    authorName: string;
    rating: number;
    comment: string;
  }): Promise<boolean> => {
    setSubmittingComment(true);
    setCommentError('');
    try {
      const cleanName = clampString(payload.authorName, LIMITS.reviewAuthorMax);
      const cleanComment = clampString(payload.comment, LIMITS.photoCommentMax);
      const cleanRating = Math.max(0, Math.min(5, Math.round(payload.rating)));
      await setDoc(doc(collection(db, 'publicPhotoComments')), {
        photoId: photo.id,
        authorName: cleanName,
        rating: cleanRating,
        comment: cleanComment,
        createdAt: serverTimestamp(),
      });

      if (!isAdmin) {
        try {
          await setDoc(doc(collection(db, 'notifications')), {
            kind: 'photo_comment',
            galleryId: '',
            clientName: clampString(cleanName, LIMITS.clientName),
            photoTitle: clampString(title, LIMITS.photoTitle),
            detail: clampString(
              `${cleanName}${cleanRating > 0 ? ` (${cleanRating}/5★)` : ''} · « ${title} » : ${cleanComment}`,
              LIMITS.notifDetail
            ),
            consentValue: '',
            isRead: false,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking notification
        }
      }

      await loadComments(photo.id);
      return true;
    } catch {
      setCommentError(
        lang === 'fr'
          ? 'Impossible de publier votre commentaire.'
          : 'Unable to post your comment.'
      );
      return false;
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'publicPhotoComments', commentId));
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      // Ignore errors
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: SHUTTER_EASE }}
      className="fixed inset-0 z-50 bg-[#0A0A0A]/96 backdrop-blur-sm flex flex-col justify-between p-4 md:p-8"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 max-w-[1400px] w-full mx-auto">
        <div className="text-xs text-[#8EB69B] flex items-center gap-2 min-w-0 truncate">
          <span className="tabular-nums">
            {String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{CATEGORY_LABELS[photo.category][lang]}</span>
          {location && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline truncate">{location}</span>
            </>
          )}
          {photo.year && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline tabular-nums">{photo.year}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setCommentsOpen((v) => !v)}
            className={`min-h-[44px] px-3.5 inline-flex items-center gap-2 border rounded text-xs font-medium transition-colors cursor-pointer ${
              commentsOpen
                ? 'border-[#8EB69B] bg-[#235347] text-[#DAF1DE]'
                : 'border-[#163832] bg-[#051F20] text-[#DAF1DE] hover:border-[#8EB69B]'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'fr' ? 'Avis' : 'Reviews'}</span>
            {comments.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#0A0A0A]/60 text-[10px] tabular-nums">
                {comments.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] hover:bg-[#163832] rounded transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 flex items-center justify-center gap-4 my-4 max-w-[1400px] w-full mx-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            className="hidden sm:inline-flex min-h-[48px] min-w-[48px] items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#0B2B26] rounded transition-colors shrink-0 cursor-pointer"
            aria-label={t.prev}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="relative max-h-[70vh] w-full flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.img
              key={photo.id}
              custom={direction}
              variants={lightboxSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4, ease: SHUTTER_EASE }}
              src={optimizeCloudinaryUrl(photo.imageUrl, 1800)}
              alt={title}
              referrerPolicy="no-referrer"
              onClick={photos.length > 1 ? goNext : undefined}
              className={`max-h-[70vh] max-w-full object-contain rounded-sm ${
                photos.length > 1 ? 'cursor-pointer' : ''
              }`}
            />
          </AnimatePresence>
        </div>

        {photos.length > 1 && !commentsOpen && (
          <button
            type="button"
            onClick={goNext}
            className="hidden sm:inline-flex min-h-[48px] px-4 items-center justify-center gap-2 border border-[#235347] bg-[#051F20] text-[#DAF1DE] hover:border-[#8EB69B] hover:bg-[#235347] rounded transition-colors shrink-0 cursor-pointer"
            aria-label={t.next}
          >
            <NextPhotoFingerCue compact />
          </button>
        )}

        {/* Expandable slide-over comments & star rating panel */}
        <AnimatePresence>
          {commentsOpen && (
            <motion.aside
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              transition={{ duration: 0.24, ease: SHUTTER_EASE }}
              className="fixed sm:static inset-x-3 bottom-3 sm:inset-auto z-20 sm:w-[340px] max-h-[72vh] overflow-y-auto shrink-0 p-4 rounded-md border border-[#235347] bg-[#051F20] shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#163832]">
                <h3 className="font-display text-lg font-semibold text-[#DAF1DE]">
                  {lang === 'fr' ? 'Appréciation & commentaires' : 'Rating & comments'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCommentsOpen(false)}
                  aria-label={t.close}
                  className="p-1 rounded text-[#8EB69B] hover:text-[#DAF1DE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <EmojiCommentBox
                lang={lang}
                comments={comments}
                loading={loadingComments}
                submitting={submittingComment}
                compact
                error={commentError}
                onSubmit={handleSubmitComment}
                onDelete={isAdmin ? handleDeleteComment : undefined}
              />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <div
        className="max-w-3xl w-full mx-auto text-center space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile pointing-finger controls */}
        {photos.length > 1 && (
          <div className="flex sm:hidden items-center justify-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label={t.prev}
              className="min-h-[44px] px-4 inline-flex items-center justify-center border border-[#163832] bg-[#051F20] text-[#DAF1DE] rounded"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={t.next}
              className="min-h-[44px] px-5 inline-flex items-center gap-2 border border-[#235347] bg-[#051F20] text-[#DAF1DE] rounded"
            >
              <NextPhotoFingerCue label={t.next} />
            </button>
          </div>
        )}

        <motion.div
          key={`meta-${photo.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: SHUTTER_EASE }}
          className="space-y-1.5"
        >
          <h3 className="font-display text-2xl font-semibold tracking-tight text-[#DAF1DE]">
            {title}
          </h3>
          {description && <p className="text-sm text-[#DAF1DE]/80 leading-relaxed">{description}</p>}
          {photo.cameraMeta && (
            <p className="text-xs text-[#8EB69B] tabular-nums">{photo.cameraMeta}</p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
