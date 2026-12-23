'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

export function Preloader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (prefersReduced) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(false), 1250);
    return () => clearTimeout(timer);
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-velvet-milk"
          aria-hidden="true"
        >
          <div className="relative flex flex-col items-center gap-4">
            <svg width="260" height="84" viewBox="0 0 260 84" className="overflow-visible">
              <defs>
                <linearGradient id="velvetStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9F86C0" />
                  <stop offset="50%" stopColor="#5E548E" />
                  <stop offset="100%" stopColor="#9F86C0" />
                </linearGradient>
              </defs>
              <motion.text
                x="50%"
                y="56"
                textAnchor="middle"
                fill="none"
                stroke="url(#velvetStroke)"
                strokeWidth="1.4"
                className="font-serif text-[58px] tracking-[0.14em]"
                initial={{ strokeDasharray: 420, strokeDashoffset: 420, opacity: 0.4 }}
                animate={{ strokeDashoffset: 0, opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              >
                Velvet
              </motion.text>
              <motion.text
                x="50%"
                y="56"
                textAnchor="middle"
                fill="rgb(var(--v-ink-rgb))"
                className="font-serif text-[58px] tracking-[0.14em]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55, duration: 0.45 }}
              >
                Velvet
              </motion.text>
            </svg>
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.35, duration: 0.6 }}
              className="h-[1px] w-28 bg-gradient-to-r from-transparent via-velvet-lavender to-transparent"
            />
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.4 }}
              className="text-[11px] uppercase tracking-[0.35em] text-velvet-muted"
            >
              Maison de Fleurs
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
