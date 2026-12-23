'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  cursorText?: string;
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
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 320, damping: 20 });
  const sy = useSpring(my, { stiffness: 320, damping: 20 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    mx.set(dx * 0.16);
    my.set(dy * 0.16);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const variantCls =
    variant === 'primary'
      ? 'bg-velvet-plum text-white hover:bg-velvet-plum-dark shadow-velvet'
      : variant === 'secondary'
        ? 'bg-velvet-milk text-velvet-ink border border-velvet-border hover:border-velvet-lavender backdrop-blur-md'
        : 'text-velvet-ink hover:bg-velvet-mist/40';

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
      whileTap={{ scale: 0.97 }}
      data-cursor={cursorText}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${variantCls} ${sizeCls} ${className}`}
      {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
    >
      {children}
    </motion.button>
  );
}
