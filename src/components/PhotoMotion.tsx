import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useRef, type ReactNode } from 'react';

export const SHUTTER_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Hairline scroll-linked exposure meter running along the bottom edge of the header.
 */
export function ExposureScrollMeter() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-[#235347] via-[#8EB69B] to-[#DAF1DE]"
    />
  );
}

/**
 * Minimalist scroll-linked 8-blade aperture iris mark for editorial dividers.
 */
export function ApertureIrisMark({ className = 'w-12 h-12' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 90]);

  return (
    <div ref={ref} aria-hidden="true" className={`inline-flex items-center justify-center ${className}`}>
      <motion.svg
        style={{ rotate }}
        viewBox="0 0 64 64"
        fill="none"
        className="w-full h-full text-[#235347]"
      >
        <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="32" cy="32" r="10" stroke="#8EB69B" strokeWidth="1.1" opacity="0.7" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <line
            key={angle}
            x1="32"
            y1="22"
            x2="44"
            y2="6"
            stroke="currentColor"
            strokeWidth="1.15"
            transform={`rotate(${angle} 32 32)`}
            strokeOpacity="0.8"
          />
        ))}
      </motion.svg>
    </div>
  );
}

/**
 * Delicate viewfinder corner crop marks that subtly tighten inward on hover.
 */
export function ViewfinderFrame({
  children,
  className = '',
  accentClass = 'border-[#8EB69B]/75',
  onHoverTighten = true,
}: {
  children: ReactNode;
  className?: string;
  accentClass?: string;
  onHoverTighten?: boolean;
}) {
  return (
    <div className={`group/vf relative ${className}`}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l transition-transform duration-300 ease-out ${accentClass} ${
          onHoverTighten ? 'group-hover/vf:translate-x-1 group-hover/vf:translate-y-1' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r transition-transform duration-300 ease-out ${accentClass} ${
          onHoverTighten ? 'group-hover/vf:-translate-x-1 group-hover/vf:translate-y-1' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l transition-transform duration-300 ease-out ${accentClass} ${
          onHoverTighten ? 'group-hover/vf:translate-x-1 group-hover/vf:-translate-y-1' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r transition-transform duration-300 ease-out ${accentClass} ${
          onHoverTighten ? 'group-hover/vf:-translate-x-1 group-hover/vf:-translate-y-1' : ''
        }`}
      />
    </div>
  );
}

/**
 * Darkroom shutter curtain reveal using GPU-composited clip-path, opacity, and subtle scale.
 */
export function ShutterReveal({
  children,
  delay = 0,
  immediate = false,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  immediate?: boolean;
  className?: string;
}) {
  const initialState = {
    clipPath: 'inset(0% 0% 10% 0%)',
    opacity: 0,
    scale: 1.03,
  };
  const finalState = {
    clipPath: 'inset(0% 0% 0% 0%)',
    opacity: 1,
    scale: 1,
  };

  if (immediate) {
    return (
      <motion.div
        initial={initialState}
        animate={finalState}
        transition={{ duration: 0.65, delay, ease: SHUTTER_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initialState}
      whileInView={finalState}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: SHUTTER_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle vertical optical parallax wrapper for featured editorial portraits.
 */
export function OpticalParallax({
  children,
  offset = 24,
  className = '',
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="w-full h-[calc(100%+48px)] -mt-6">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Film-strip vertical rail that draws downward as the timeline enters view.
 */
export function FilmTimelineRail({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 85%', 'end 65%'],
  });
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
  });

  return (
    <div ref={ref} aria-hidden="true" className={`relative w-px bg-[#163832] ${className}`}>
      <motion.div
        style={{ scaleY, transformOrigin: '50% 0%' }}
        className="w-full h-full bg-gradient-to-b from-[#DAF1DE] via-[#8EB69B] to-[#235347]"
      />
    </div>
  );
}

/**
 * Minimal editorial line-art hand pointing right (for next-photo navigation cues).
 */
export function PointingHandRightIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M13 8h11a1.9 1.9 0 0 1 0 3.8H16" />
      <path d="M16 11.8h1.5a1.8 1.8 0 0 1 0 3.6H15" />
      <path d="M15 15.4h1.1a1.75 1.75 0 0 1 0 3.5H13" />
      <path d="M13 18.9h-.8a1.65 1.65 0 0 1-1.6-1.2" />
      <path d="M13 8V6.2c0-1.2.6-2.3 1.7-2.9l.8-.4a1.6 1.6 0 0 1 2.2 1.9l-.6 3.2" />
      <path d="M13 8H9.2A5.2 5.2 0 0 0 4 13.2v.6a5.1 5.1 0 0 0 5.1 5.1h1.5" />
    </svg>
  );
}

/**
 * Subtle animated pointing-finger cue nudging horizontally toward the next photo.
 */
export function NextPhotoFingerCue({
  label,
  compact = false,
  className = 'text-[#DAF1DE]',
}: {
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {label && !compact && (
        <span className="text-xs tracking-[0.08em] font-medium whitespace-nowrap">
          {label}
        </span>
      )}
      <motion.span
        animate={{ x: [0, 6, 0] }}
        transition={{ duration: 1.55, repeat: Infinity, ease: 'easeInOut' }}
        className="inline-flex items-center justify-center"
      >
        <PointingHandRightIcon className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
      </motion.span>
    </span>
  );
}

