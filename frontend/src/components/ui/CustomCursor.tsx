'use client';

import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [isHovering, setIsHovering] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const x = useSpring(mouseX, { stiffness: 420, damping: 32, mass: 0.5 });
  const y = useSpring(mouseY, { stiffness: 420, damping: 32, mass: 0.5 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest<HTMLElement>('[data-cursor]');
      if (cursorEl) {
        setLabel(cursorEl.getAttribute('data-cursor'));
        setIsHovering(true);
      } else if (target?.closest('button, a, [role="button"]')) {
        setLabel(null);
        setIsHovering(true);
      } else {
        setLabel(null);
        setIsHovering(false);
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [mouseX, mouseY, prefersReduced]);

  if (!enabled) return null;

  return (
    <motion.div
      style={{ x, y }}
      className="pointer-events-none fixed top-0 left-0 z-[95] -translate-x-1/2 -translate-y-1/2 hidden lg:flex items-center justify-center"
      aria-hidden="true"
    >
      <motion.div
        animate={{
          width: label ? 88 : isHovering ? 44 : 24,
          height: label ? 88 : isHovering ? 44 : 24,
          backgroundColor: label
            ? 'rgba(94, 84, 142, 0.88)'
            : isHovering
              ? 'rgba(159, 134, 192, 0.18)'
              : 'rgba(159, 134, 192, 0.08)',
          borderColor: label ? 'rgba(94, 84, 142, 0.95)' : 'rgba(159, 134, 192, 0.65)',
        }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="rounded-full border backdrop-blur-[2px] flex items-center justify-center"
      >
        {label && (
          <span className="text-[11px] font-medium tracking-wide text-white text-center px-2">
            {label}
          </span>
        )}
      </motion.div>
    </motion.div>
  );
}
