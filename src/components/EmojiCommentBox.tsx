import { Send, Star, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { LIMITS } from '../lib/validation';
import type { Language, PhotoCommentItem } from '../types';

export const QUICK_EMOJIS = ['❤️', '🔥', '👏', '✨', '😍', '📸', '🙌', '👌', '💯', '🌟', '😊', '🤍'];

function formatCommentDate(ts: { toDate?: () => Date } | null | undefined, lang: Language): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  return ts.toDate().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function StarRatingDisplay({
  value,
  size = 'sm',
}: {
  value: number;
  size?: 'xs' | 'sm' | 'md';
}) {
  const iconCls =
    size === 'xs' ? 'w-3 h-3' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${iconCls} ${
            n <= rounded ? 'fill-[#8EB69B] text-[#8EB69B]' : 'text-[#235347]'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function StarRatingPicker({
  value,
  onChange,
  lang,
  allowClear = false,
  size = 'md',
}: {
  value: number;
  onChange: (next: number) => void;
  lang: Language;
  allowClear?: boolean;
  size?: 'sm' | 'md';
}) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const iconCls = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';

  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={lang === 'fr' ? 'Note sur 5' : 'Rating out of 5'}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(allowClear && value === n ? 0 : n)}
          aria-label={`${n} / 5`}
          aria-pressed={value === n}
          className="p-0.5 transition-transform hover:scale-110 focus-visible:outline-[#8EB69B] rounded cursor-pointer"
        >
          <Star
            className={`${iconCls} transition-colors ${
              n <= active ? 'fill-[#DAF1DE] text-[#DAF1DE]' : 'text-[#235347]'
            }`}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="ml-1.5 text-xs text-[#8EB69B] tabular-nums">{value}/5</span>
      )}
    </div>
  );
}

export function EmojiQuickPicker({
  onSelect,
  lang,
  compact = false,
}: {
  onSelect: (emoji: string) => void;
  lang: Language;
  compact?: boolean;
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-1"
      role="group"
      aria-label={lang === 'fr' ? 'Ajouter un émoji' : 'Add an emoji'}
    >
      {QUICK_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          aria-label={emoji}
          className={`${
            compact ? 'min-w-[30px] h-[30px] text-sm' : 'min-w-[34px] h-[34px] text-base'
          } inline-flex items-center justify-center rounded border border-[#163832] bg-[#0A0A0A]/80 hover:border-[#8EB69B] hover:bg-[#0B2B26] transition-colors cursor-pointer`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

interface EmojiCommentBoxProps {
  lang: Language;
  comments: PhotoCommentItem[];
  loading?: boolean;
  submitting?: boolean;
  defaultAuthorName?: string;
  compact?: boolean;
  error?: string;
  onSubmit: (payload: { authorName: string; rating: number; comment: string }) => Promise<boolean>;
  onDelete?: (commentId: string) => Promise<void>;
}

export function EmojiCommentBox({
  lang,
  comments,
  loading = false,
  submitting = false,
  defaultAuthorName = '',
  compact = false,
  error = '',
  onSubmit,
  onDelete,
}: EmojiCommentBoxProps) {
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [localError, setLocalError] = useState('');

  const ratedComments = comments.filter((c) => c.rating > 0);
  const avgRating =
    ratedComments.length > 0
      ? ratedComments.reduce((acc, c) => acc + c.rating, 0) / ratedComments.length
      : 0;

  const appendEmoji = (emoji: string) => {
    setComment((prev) => {
      const next = prev ? `${prev}${emoji}` : emoji;
      return next.slice(0, LIMITS.photoCommentMax);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();
    if (!cleanName) {
      setLocalError(lang === 'fr' ? 'Indiquez votre prénom ou nom.' : 'Please enter your name.');
      return;
    }
    if (!cleanComment) {
      setLocalError(
        lang === 'fr'
          ? 'Écrivez un commentaire ou ajoutez un émoji.'
          : 'Write a comment or pick an emoji.'
      );
      return;
    }
    const ok = await onSubmit({ authorName: cleanName, rating, comment: cleanComment });
    if (ok) {
      setComment('');
      setRating(0);
    }
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {avgRating > 0 && (
        <div className="flex items-center gap-2 text-xs text-[#8EB69B]">
          <StarRatingDisplay value={avgRating} size="xs" />
          <span className="tabular-nums font-medium text-[#DAF1DE]">
            {avgRating.toFixed(1)}/5
          </span>
          <span>
            ({ratedComments.length}{' '}
            {lang === 'fr'
              ? ratedComments.length > 1
                ? 'notes'
                : 'note'
              : ratedComments.length > 1
                ? 'ratings'
                : 'rating'}
            )
          </span>
        </div>
      )}

      {/* Existing comments list */}
      <div
        className={`${
          compact ? 'max-h-[200px]' : 'max-h-[260px]'
        } overflow-y-auto space-y-2 pr-1`}
      >
        {loading ? (
          <p className="text-xs text-[#8EB69B]">
            {lang === 'fr' ? 'Chargement des commentaires...' : 'Loading comments...'}
          </p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-[#8EB69B]/80 italic">
            {lang === 'fr'
              ? 'Aucun commentaire pour le moment. Soyez le premier !'
              : 'No comments yet. Be the first to react!'}
          </p>
        ) : (
          comments.map((item) => (
            <div
              key={item.id}
              className="p-2.5 rounded border border-[#163832] bg-[#0A0A0A]/75 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-medium text-[#DAF1DE] truncate">
                    {item.authorName}
                  </span>
                  {item.rating > 0 && <StarRatingDisplay value={item.rating} size="xs" />}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.createdAt && (
                    <span className="text-[10px] text-[#8EB69B]/70 tabular-nums">
                      {formatCommentDate(item.createdAt, lang)}
                    </span>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => void onDelete(item.id)}
                      aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                      className="p-1 text-red-300/75 hover:text-red-200 hover:bg-red-950/40 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#DAF1DE]/90 leading-relaxed whitespace-pre-wrap break-words">
                {item.comment}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Add comment form */}
      <form onSubmit={handleSubmit} className="space-y-2.5 pt-2 border-t border-[#163832]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            maxLength={LIMITS.reviewAuthorMax}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={lang === 'fr' ? 'Votre nom *' : 'Your name *'}
            className="flex-1 min-w-[130px] min-h-[36px] px-3 py-1.5 rounded bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] text-xs text-[#DAF1DE] placeholder:text-[#8EB69B]/50 outline-none"
          />
          <StarRatingPicker
            value={rating}
            onChange={setRating}
            lang={lang}
            allowClear
            size="sm"
          />
        </div>

        <EmojiQuickPicker onSelect={appendEmoji} lang={lang} compact />

        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            maxLength={LIMITS.photoCommentMax}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              lang === 'fr'
                ? 'Votre commentaire avec émojis...'
                : 'Your comment with emojis...'
            }
            className="flex-1 px-3 py-2 rounded bg-[#0A0A0A] border border-[#163832] focus:border-[#8EB69B] text-xs text-[#DAF1DE] placeholder:text-[#8EB69B]/50 outline-none resize-none"
          />
          <button
            type="submit"
            disabled={submitting}
            aria-label={lang === 'fr' ? 'Envoyer' : 'Send'}
            className="min-h-[42px] px-3.5 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'fr' ? 'Publier' : 'Post'}</span>
          </button>
        </div>

        {(localError || error) && (
          <p role="alert" className="text-[11px] text-red-300">
            {localError || error}
          </p>
        )}
      </form>
    </div>
  );
}
