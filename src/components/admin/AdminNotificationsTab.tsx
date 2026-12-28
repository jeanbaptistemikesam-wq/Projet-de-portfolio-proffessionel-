import { deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import {
  Bell,
  CheckCheck,
  Download,
  Gift,
  MessageSquareHeart,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { AdminNotification, Language, NotificationKind, PromoCodeRecord } from '../../types';

interface Props {
  lang: Language;
  notifications: AdminNotification[];
  promoCodes: PromoCodeRecord[];
  onRefresh: () => Promise<void>;
}

function formatDate(ts?: { toDate?: () => Date } | null, lang: Language = 'fr'): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  return ts.toDate().toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function AdminNotificationsTab({ lang, notifications, promoCodes, onRefresh }: Props) {
  const [filter, setFilter] = useState<'all' | NotificationKind>('all');
  const [busy, setBusy] = useState(false);

  const unread = notifications.filter((n) => !n.isRead);
  const filtered = filter === 'all' ? notifications : notifications.filter((n) => n.kind === filter);

  const handleMarkRead = async (item: AdminNotification) => {
    if (item.isRead) return;
    try {
      await updateDoc(doc(db, 'notifications', item.id), { isRead: true });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${item.id}`);
    }
  };

  const handleMarkAllRead = async () => {
    if (unread.length === 0) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      for (const n of unread.slice(0, 50)) {
        batch.update(doc(db, 'notifications', n.id), { isRead: true });
      }
      await batch.commit();
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNotif = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
    }
  };

  const handleTogglePromoStatus = async (promo: PromoCodeRecord) => {
    const nextStatus = promo.promoStatus === 'earned' ? 'redeemed' : 'earned';
    try {
      await updateDoc(doc(db, 'promoCodes', promo.id), { promoStatus: nextStatus });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `promoCodes/${promo.id}`);
    }
  };

  const handleDeletePromo = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'promoCodes', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `promoCodes/${id}`);
    }
  };

  return (
    <div className="space-y-10">
      {/* Notifications feed */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', lang === 'fr' ? 'Tout' : 'All'],
              ['photo_download', lang === 'fr' ? 'Téléchargements' : 'Downloads'],
              ['consent_update', lang === 'fr' ? 'Consentements Oui/Non' : 'Consent Yes/No'],
              ['client_review', lang === 'fr' ? 'Avis clients' : 'Client reviews'],
              ['photo_comment', lang === 'fr' ? 'Commentaires photos' : 'Photo comments'],
              ['promo_won', lang === 'fr' ? 'Codes promo' : 'Promo codes'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[36px] px-3 rounded text-xs font-medium transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-[#235347] text-[#DAF1DE]'
                    : 'bg-[#051F20] border border-[#163832] text-[#8EB69B] hover:text-[#DAF1DE]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {unread.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleMarkAllRead()}
              className="min-h-[36px] px-3.5 rounded border border-[#235347] bg-[#0B2B26] text-xs font-medium text-[#DAF1DE] hover:border-[#8EB69B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'fr' ? 'Tout marquer lu' : 'Mark all read'} ({unread.length})
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 rounded-md border border-dashed border-[#163832] text-center text-sm text-[#8EB69B] space-y-2">
            <Bell className="w-5 h-5 mx-auto opacity-70" aria-hidden="true" />
            <p>
              {lang === 'fr'
                ? 'Aucune notification pour cette sélection.'
                : 'No notifications for this filter.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.isRead
                    ? 'border-[#163832] bg-[#051F20]/50'
                    : 'border-[#8EB69B]/60 bg-[#0B2B26]/80'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded border border-[#235347] bg-[#0A0A0A] flex items-center justify-center shrink-0 text-[#8EB69B]">
                    {n.kind === 'photo_download' && <Download className="w-4 h-4" />}
                    {n.kind === 'promo_won' && <Gift className="w-4 h-4" />}
                    {n.kind === 'client_review' && <Star className="w-4 h-4" />}
                    {n.kind === 'photo_comment' && <MessageSquareHeart className="w-4 h-4" />}
                    {n.kind === 'consent_update' &&
                      (n.consentValue === 'no' ? (
                        <ThumbsDown className="w-4 h-4 text-red-300" />
                      ) : (
                        <ThumbsUp className="w-4 h-4 text-[#8EB69B]" />
                      ))}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm text-[#DAF1DE]">{n.detail}</p>
                    <p className="text-xs text-[#8EB69B] flex flex-wrap gap-x-2">
                      {n.clientName && <span>{n.clientName}</span>}
                      {n.photoTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{n.photoTitle}</span>
                        </>
                      )}
                      {n.createdAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDate(n.createdAt, lang)}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(n)}
                      className="px-2.5 py-1.5 rounded bg-[#235347] hover:bg-[#8EB69B] text-[11px] font-medium text-[#DAF1DE] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      {lang === 'fr' ? 'Marquer lu' : 'Mark read'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteNotif(n.id)}
                    aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    className="p-1.5 rounded text-red-300/80 hover:text-red-200 hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Promo codes table */}
      <div className="space-y-4 border-t border-[#163832] pt-8">
        <h2 className="font-display text-2xl font-semibold text-[#DAF1DE]">
          {lang === 'fr'
            ? `Codes promo puzzle gagnés (${promoCodes.length})`
            : `Puzzle promo codes earned (${promoCodes.length})`}
        </h2>

        {promoCodes.length === 0 ? (
          <p className="text-xs text-[#8EB69B]">
            {lang === 'fr'
              ? 'Aucun code promo n’a encore été gagné.'
              : 'No promo codes have been won yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {promoCodes.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-md border border-[#163832] bg-[#051F20] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm text-[#DAF1DE] tracking-wider">{p.code}</span>
                  <span className="text-xs font-medium text-[#8EB69B] tabular-nums">
                    -{p.discountPercent}%
                  </span>
                </div>
                <p className="text-xs text-[#8EB69B] truncate">
                  {p.photoTitle} · {Math.floor(p.elapsedSeconds / 60)}m
                  {String(p.elapsedSeconds % 60).padStart(2, '0')}s
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#163832]">
                  <button
                    type="button"
                    onClick={() => void handleTogglePromoStatus(p)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                      p.promoStatus === 'redeemed'
                        ? 'bg-[#0A0A0A] text-[#8EB69B] border border-[#163832]'
                        : 'bg-[#235347] text-[#DAF1DE]'
                    }`}
                  >
                    {p.promoStatus === 'redeemed'
                      ? lang === 'fr'
                        ? 'Utilisé'
                        : 'Redeemed'
                      : lang === 'fr'
                        ? 'Actif (marquer utilisé)'
                        : 'Active (mark used)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePromo(p.id)}
                    aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    className="p-1 rounded text-red-300/80 hover:text-red-200 cursor-pointer"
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
  );
}
