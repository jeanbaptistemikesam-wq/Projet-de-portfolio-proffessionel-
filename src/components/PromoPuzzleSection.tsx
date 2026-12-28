import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Gift,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../lib/firebase';
import { clampString, generatePromoCode, LIMITS, optimizeCloudinaryUrl } from '../lib/validation';
import type { AppSettings, Language, PhotoItem } from '../types';
import { SHUTTER_EASE, ViewfinderFrame } from './PhotoMotion';

interface Props {
  lang: Language;
  photos: PhotoItem[];
  settings: AppSettings;
  onUsePromoCode: (code: string, discountPercent: number) => void;
}

const LAST_PUZZLE_PHOTO_KEY = 'jm_last_puzzle_photo_id';

function isSolved(tiles: number[]): boolean {
  return tiles.every((val, idx) => val === idx);
}

function createShuffledTiles(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  const minMisplaced = Math.ceil(count * 0.75);
  // Crypto-backed Fisher-Yates shuffle guaranteeing a tough scramble (>=75% misplaced)
  let attempts = 0;
  do {
    const rand = new Uint32Array(count);
    crypto.getRandomValues(rand);
    for (let i = count - 1; i > 0; i -= 1) {
      const j = rand[i] % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    attempts += 1;
  } while (
    (isSolved(arr) || arr.filter((val, idx) => val !== idx).length < minMisplaced) &&
    attempts < 25
  );
  if (isSolved(arr) && count >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function pickDifferentPhoto(photos: PhotoItem[]): PhotoItem | null {
  if (photos.length === 0) return null;
  if (photos.length === 1) return photos[0];
  let lastId = '';
  try {
    lastId = sessionStorage.getItem(LAST_PUZZLE_PHOTO_KEY) || localStorage.getItem(LAST_PUZZLE_PHOTO_KEY) || '';
  } catch {
    // Ignore storage issues
  }
  const candidates = photos.filter((p) => p.id !== lastId);
  const pool = candidates.length > 0 ? candidates : photos;
  const rand = new Uint32Array(1);
  crypto.getRandomValues(rand);
  const chosen = pool[rand[0] % pool.length];
  try {
    sessionStorage.setItem(LAST_PUZZLE_PHOTO_KEY, chosen.id);
    localStorage.setItem(LAST_PUZZLE_PHOTO_KEY, chosen.id);
  } catch {
    // Ignore storage issues
  }
  return chosen;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PromoPuzzleSection({ lang, photos, settings, onUsePromoCode }: Props) {
  const gridSize = settings.puzzleGridSize === 4 ? 4 : 3;
  const tileCount = gridSize * gridSize;
  const timeLimitSec = Math.max(60, Math.round(settings.puzzleTimeLimitMinutes) * 60);
  const discount = Math.max(1, Math.min(50, Math.round(settings.puzzleDiscountPercent)));

  const [puzzlePhoto, setPuzzlePhoto] = useState<PhotoItem | null>(() => pickDifferentPhoto(photos));
  const [tiles, setTiles] = useState<number[]>(() => createShuffledTiles(tileCount));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const [remainingSec, setRemainingSec] = useState(timeLimitSec);
  const [status, setStatus] = useState<'playing' | 'won' | 'expired'>('playing');
  const [showPreview, setShowPreview] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [elapsedOnWin, setElapsedOnWin] = useState(0);
  const [savingPromo, setSavingPromo] = useState(false);
  const [copied, setCopied] = useState(false);
  const savedOnceRef = useRef(false);

  const resetPuzzle = useCallback(
    (rotatePhoto: boolean) => {
      if (rotatePhoto && photos.length > 0) {
        setPuzzlePhoto((prev) => {
          const pool = photos.length > 1 ? photos.filter((p) => p.id !== prev?.id) : photos;
          const rand = new Uint32Array(1);
          crypto.getRandomValues(rand);
          const next = pool[rand[0] % pool.length];
          try {
            localStorage.setItem(LAST_PUZZLE_PHOTO_KEY, next.id);
          } catch {
            // Ignore
          }
          return next;
        });
      }
      setTiles(createShuffledTiles(tileCount));
      setSelectedSlot(null);
      setMoves(0);
      setStarted(false);
      setRemainingSec(timeLimitSec);
      setStatus('playing');
      setShowPreview(false);
      setPromoCode('');
      setElapsedOnWin(0);
      setCopied(false);
      savedOnceRef.current = false;
    },
    [photos, tileCount, timeLimitSec]
  );

  // Sync when gridSize or timeLimit changes from Admin settings
  useEffect(() => {
    setTiles(createShuffledTiles(tileCount));
    setRemainingSec(timeLimitSec);
    setStarted(false);
    setStatus('playing');
    setSelectedSlot(null);
    setMoves(0);
    setPromoCode('');
    savedOnceRef.current = false;
  }, [tileCount, timeLimitSec]);

  // Ensure a valid photo is selected if Firestore photos arrive later
  useEffect(() => {
    if (!puzzlePhoto && photos.length > 0) {
      setPuzzlePhoto(pickDifferentPhoto(photos));
    }
  }, [photos, puzzlePhoto]);

  // Live countdown timer once the player begins interacting
  useEffect(() => {
    if (!started || status !== 'playing') return;
    const interval = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setStatus('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, status]);

  // Auto-hide the original preview after 3 seconds to keep the challenge fair and demanding
  useEffect(() => {
    if (!showPreview || status !== 'playing') return;
    const timer = window.setTimeout(() => {
      setShowPreview(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [showPreview, status]);

  const recordWin = useCallback(
    async (elapsed: number, photo: PhotoItem) => {
      if (savedOnceRef.current) return;
      savedOnceRef.current = true;
      const code = generatePromoCode(discount);
      setPromoCode(code);
      setElapsedOnWin(elapsed);
      setSavingPromo(true);
      try {
        const promoRef = doc(collection(db, 'promoCodes'));
        await setDoc(promoRef, {
          code: clampString(code, LIMITS.promoCodeMax),
          discountPercent: discount,
          elapsedSeconds: Math.max(1, Math.min(3600, elapsed)),
          photoId: clampString(photo.id, LIMITS.id),
          photoTitle: clampString(lang === 'fr' ? photo.titleFr : photo.titleEn, LIMITS.photoTitle),
          promoStatus: 'earned',
          createdAt: serverTimestamp(),
        });
        const notifRef = doc(collection(db, 'notifications'));
        await setDoc(notifRef, {
          kind: 'promo_won',
          galleryId: '',
          clientName: lang === 'fr' ? 'Visiteur (Puzzle)' : 'Visitor (Puzzle)',
          photoTitle: clampString(lang === 'fr' ? photo.titleFr : photo.titleEn, LIMITS.photoTitle),
          detail: clampString(
            lang === 'fr'
              ? `Code -${discount}% gagné (${code}) en ${formatClock(elapsed)}.`
              : `${discount}% off code won (${code}) in ${formatClock(elapsed)}.`,
            LIMITS.notifDetail
          ),
          consentValue: '',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        // Keep the won code visible to the user even if remote logging encounters a transient error
        console.warn('Promo code logging skipped:', err);
      } finally {
        setSavingPromo(false);
      }
    },
    [discount, lang]
  );

  const handleTileClick = (slotIndex: number) => {
    if (status !== 'playing' || !puzzlePhoto) return;
    if (!started) setStarted(true);

    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }
    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }

    const nextTiles = [...tiles];
    [nextTiles[selectedSlot], nextTiles[slotIndex]] = [
      nextTiles[slotIndex],
      nextTiles[selectedSlot],
    ];
    setTiles(nextTiles);
    setSelectedSlot(null);
    setMoves((m) => m + 1);

    if (isSolved(nextTiles)) {
      const elapsed = Math.max(1, timeLimitSec - remainingSec);
      setStatus('won');
      void recordWin(elapsed, puzzlePhoto);
    }
  };

  const handleCopy = async () => {
    if (!promoCode) return;
    try {
      await navigator.clipboard.writeText(promoCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const imageSrc = useMemo(
    () => (puzzlePhoto ? optimizeCloudinaryUrl(puzzlePhoto.imageUrl, 900) : ''),
    [puzzlePhoto]
  );

  if (!settings.puzzleEnabled || !puzzlePhoto || !imageSrc) {
    return null;
  }

  const solvedCount = tiles.filter((val, idx) => val === idx).length;
  const promoNote = (lang === 'fr' ? settings.promoNoteFr : settings.promoNoteEn).trim();

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: SHUTTER_EASE }}
      className="max-w-[1280px] mx-auto px-5 md:px-10"
      aria-label={lang === 'fr' ? 'Jeu promotionnel puzzle photo' : 'Photo puzzle promotion game'}
    >
      <div className="rounded-md border border-[#163832] bg-[#051F20]/80 p-6 sm:p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Copy & controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase text-[#8EB69B]">
              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'fr' ? `Offre interactive · -${discount}%` : `Interactive Offer · ${discount}% Off`}
            </p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-[#DAF1DE] leading-[1.02]">
              {lang === 'fr'
                ? `Recomposez la photo, gagnez -${discount}%`
                : `Solve the photo, earn ${discount}% off`}
            </h2>
            <p className="text-sm md:text-base text-[#DAF1DE]/80 leading-relaxed">
              {lang === 'fr'
                ? `À chaque visite, un nouveau puzzle vous attend. Cliquez sur deux pièces pour les échanger et terminez l'image en moins de ${settings.puzzleTimeLimitMinutes} minutes pour obtenir un code promo de ${discount}%.`
                : `Every visit brings a new photo puzzle. Tap two tiles to swap them and complete the frame in under ${settings.puzzleTimeLimitMinutes} minutes to unlock a ${discount}% promo code.`}
            </p>
          </div>

          {/* Live stats row */}
          <div className="grid grid-cols-3 gap-3 border-y border-[#163832] py-4 text-left">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8EB69B]">
                {lang === 'fr' ? 'Temps' : 'Time left'}
              </p>
              <p
                className={`mt-0.5 font-display text-2xl font-semibold tabular-nums flex items-center gap-1.5 ${
                  status === 'expired'
                    ? 'text-red-300'
                    : remainingSec <= 30 && started
                      ? 'text-amber-300'
                      : 'text-[#DAF1DE]'
                }`}
              >
                <Clock className="w-4 h-4 text-[#8EB69B]" aria-hidden="true" />
                {formatClock(remainingSec)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8EB69B]">
                {lang === 'fr' ? 'Coups' : 'Moves'}
              </p>
              <p className="mt-0.5 font-display text-2xl font-semibold tabular-nums text-[#DAF1DE]">
                {moves}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8EB69B]">
                {lang === 'fr' ? 'Placées' : 'Placed'}
              </p>
              <p className="mt-0.5 font-display text-2xl font-semibold tabular-nums text-[#DAF1DE]">
                {solvedCount}/{tileCount}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="min-h-[42px] px-4 py-2 text-xs font-medium rounded border border-[#235347] bg-[#0B2B26] text-[#DAF1DE] hover:border-[#8EB69B] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPreview
                ? lang === 'fr'
                  ? 'Aperçu (3s)'
                  : 'Preview (3s)'
                : lang === 'fr'
                  ? 'Aperçu rapide (3s)'
                  : 'Quick peek (3s)'}
            </button>
            <button
              type="button"
              onClick={() => resetPuzzle(true)}
              className="min-h-[42px] px-4 py-2 text-xs font-medium rounded border border-[#163832] bg-[#0A0A0A]/60 text-[#8EB69B] hover:text-[#DAF1DE] hover:border-[#235347] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'fr' ? 'Nouveau puzzle' : 'New puzzle'}
            </button>
          </div>

          {/* Win / Expired feedback */}
          <AnimatePresence mode="wait">
            {status === 'won' && (
              <motion.div
                key="puzzle-won"
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: SHUTTER_EASE }}
                className="p-5 rounded-md border border-[#8EB69B]/70 bg-[#0B2B26] space-y-4"
              >
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-[#DAF1DE] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="font-display text-2xl font-semibold text-[#DAF1DE]">
                      {lang === 'fr'
                        ? `Bravo ! -${discount}% débloqué`
                        : `Congratulations! ${discount}% unlocked`}
                    </h3>
                    <p className="text-xs text-[#8EB69B]">
                      {lang === 'fr'
                        ? `Résolu en ${formatClock(elapsedOnWin)} (${moves} coups).`
                        : `Solved in ${formatClock(elapsedOnWin)} (${moves} moves).`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded bg-[#0A0A0A] border border-[#235347]">
                  <span className="font-mono text-sm tracking-wider text-[#DAF1DE]">
                    {promoCode || '...'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="px-3 py-1.5 rounded text-xs font-medium bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied
                      ? lang === 'fr'
                        ? 'Copié'
                        : 'Copied'
                      : lang === 'fr'
                        ? 'Copier'
                        : 'Copy'}
                  </button>
                </div>

                {promoNote && <p className="text-xs text-[#DAF1DE]/80 leading-relaxed">{promoNote}</p>}

                <button
                  type="button"
                  disabled={savingPromo || !promoCode}
                  onClick={() => onUsePromoCode(promoCode, discount)}
                  className="w-full min-h-[42px] px-4 py-2 rounded bg-[#DAF1DE] text-[#0A0A0A] hover:bg-[#8EB69B] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {lang === 'fr' ? 'Utiliser ce code sur un devis' : 'Apply code to a quote'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}

            {status === 'expired' && (
              <motion.div
                key="puzzle-expired"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-md border border-red-400/40 bg-red-950/25 space-y-3"
              >
                <p className="text-sm text-red-200">
                  {lang === 'fr'
                    ? `Temps écoulé (${settings.puzzleTimeLimitMinutes} min). Relancez un nouveau puzzle pour retenter votre chance.`
                    : `Time is up (${settings.puzzleTimeLimitMinutes} min). Launch a new puzzle to try again.`}
                </p>
                <button
                  type="button"
                  onClick={() => resetPuzzle(true)}
                  className="min-h-[38px] px-4 py-1.5 rounded bg-[#235347] text-[#DAF1DE] hover:bg-[#8EB69B] hover:text-[#0A0A0A] text-xs font-medium cursor-pointer"
                >
                  {lang === 'fr' ? 'Réessayer avec une nouvelle photo' : 'Retry with a new photo'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Interactive Puzzle Board */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <ViewfinderFrame
            className="w-full max-w-[440px] aspect-square rounded-md overflow-hidden border border-[#235347] bg-[#0A0A0A] p-1.5"
            accentClass="border-[#8EB69B]/65"
            onHoverTighten={false}
          >
            {showPreview || status === 'won' ? (
              <motion.img
                key={`full-${puzzlePhoto.id}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: SHUTTER_EASE }}
                src={imageSrc}
                alt={lang === 'fr' ? puzzlePhoto.titleFr : puzzlePhoto.titleEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-sm"
              />
            ) : (
              <div
                className="w-full h-full grid gap-[2px]"
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
              >
                {tiles.map((pieceIndex, slotIndex) => {
                  const row = Math.floor(pieceIndex / gridSize);
                  const col = pieceIndex % gridSize;
                  const bgX = gridSize > 1 ? (col / (gridSize - 1)) * 100 : 0;
                  const bgY = gridSize > 1 ? (row / (gridSize - 1)) * 100 : 0;
                  const isSelected = selectedSlot === slotIndex;

                  return (
                    <button
                      key={`${puzzlePhoto.id}-slot-${slotIndex}`}
                      type="button"
                      onClick={() => handleTileClick(slotIndex)}
                      aria-label={
                        lang === 'fr'
                          ? `Pièce ${slotIndex + 1} sur ${tileCount}`
                          : `Tile ${slotIndex + 1} of ${tileCount}`
                      }
                      aria-pressed={isSelected}
                      style={{
                        backgroundImage: `url("${imageSrc}")`,
                        backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                      }}
                      className={`relative w-full h-full rounded-[2px] overflow-hidden transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#DAF1DE] ${
                        isSelected
                          ? 'ring-2 ring-[#DAF1DE] scale-[0.95] z-10'
                          : 'hover:opacity-90'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </ViewfinderFrame>
          <p className="mt-3 text-xs text-[#8EB69B] text-center">
            {lang === 'fr'
              ? `${gridSize}×${gridSize} pièces · ${started ? 'Chronomètre actif' : 'Le chronomètre démarre au premier clic'}`
              : `${gridSize}×${gridSize} tiles · ${started ? 'Timer running' : 'Timer starts on first tap'}`}
          </p>
        </div>
      </div>
    </motion.section>
  );
}
