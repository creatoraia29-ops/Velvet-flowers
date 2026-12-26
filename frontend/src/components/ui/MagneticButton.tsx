'use client';

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  cursorText?: string;
}

interface PressRipple {
  id: number;
  x: number;
  y: number;
}

export function MagneticButton({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  cursorText,
  onClick,
  ...props
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<PressRipple[]>([]);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 320, damping: 20 });
  const sy = useSpring(my, { stiffness: 320, damping: 20 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    mx.set(dx * 0.14);
    my.set(dy * 0.14);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!prefersReduced && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const id = Date.now() + Math.random();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 500);
    }
    onClick?.(e);
  };

  const variantCls =
    variant === 'primary'
      ? 'bg-velvet-plum text-white border border-transparent hover:bg-velvet-plum-dark shadow-velvet'
      : variant === 'secondary'
        ? 'bg-white/85 text-velvet-ink border border-velvet-border hover:border-velvet-plum backdrop-blur-md'
        : 'text-velvet-ink border border-transparent hover:bg-velvet-mist/40';

  const sizeCls =
    size === 'sm'
      ? 'px-4 py-2 text-xs'
      : size === 'lg'
        ? 'px-7 py-3.5 text-sm'
        : 'px-5 py-2.5 text-sm';

  return (
    <motion.button
      ref={ref}
      style={prefersReduced ? undefined : { x: sx, y: sy }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      data-cursor={cursorText}
      onClick={handleClick}
      className={`velvet-btn-press inline-flex items-center justify-center gap-2 rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed ${variantCls} ${sizeCls} ${className}`}
      {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
    >
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ scale: 0, opacity: 0.38 }}
            animate={{ scale: 2.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: r.x - 40, top: r.y - 40, width: 80, height: 80 }}
            className={`pointer-events-none absolute rounded-full ${
              variant === 'primary' ? 'bg-white/50' : 'bg-velvet-plum/25'
            }`}
          />
        ))}
      </AnimatePresence>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
