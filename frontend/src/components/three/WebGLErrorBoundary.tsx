'use client';

import React from 'react';

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode; fallback?: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="w-full h-full flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-velvet-mist/60 via-white to-velvet-milk p-8 text-center border border-velvet-border">
            <svg width="140" height="140" viewBox="0 0 140 140" className="mb-4">
              <circle cx="70" cy="70" r="56" fill="#E6E0F8" opacity="0.55" />
              <ellipse cx="70" cy="56" rx="22" ry="30" fill="#9F86C0" opacity="0.85" />
              <ellipse cx="52" cy="64" rx="18" ry="26" transform="rotate(-22 52 64)" fill="#B8A3D6" opacity="0.8" />
              <ellipse cx="88" cy="64" rx="18" ry="26" transform="rotate(22 88 64)" fill="#B8A3D6" opacity="0.8" />
              <ellipse cx="70" cy="66" rx="14" ry="20" fill="#5E548E" opacity="0.9" />
              <path d="M70 86 L70 124" stroke="#6E8275" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <p className="font-serif text-xl text-velvet-plum">Velvet Botanical Atelier</p>
            <p className="text-xs text-velvet-muted mt-1">Интерактивная 3D-сцена (режим совместимости)</p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
