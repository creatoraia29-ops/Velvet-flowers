'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface BoutiqueLocation {
  id: string;
  districtRu: string;
  districtUz: string;
  nameRu: string;
  nameUz: string;
  addressRu: string;
  addressUz: string;
  landmarkRu: string;
  landmarkUz: string;
  hours: string;
  phone: string;
  coords: [number, number];
}

interface TashkentMapCanvasProps {
  boutiques: BoutiqueLocation[];
  activeId: string;
  onSelect: (id: string) => void;
  lang: 'ru' | 'uz';
}

function createVelvetPin(isActive: boolean): L.DivIcon {
  return L.divIcon({
    className: 'velvet-pin-icon',
    html: `<div class="velvet-pin-wrapper ${isActive ? 'is-active' : ''}">
      <span class="velvet-pin-pulse"></span>
      <span class="velvet-pin-core"></span>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
}

function buildPopupHtml(b: BoutiqueLocation, lang: 'ru' | 'uz'): string {
  const name = lang === 'uz' ? b.nameUz : b.nameRu;
  const district = lang === 'uz' ? b.districtUz : b.districtRu;
  const address = lang === 'uz' ? b.addressUz : b.addressRu;
  const routeLabel = lang === 'uz' ? "Yo'nalish tuzish" : 'Построить маршрут';
  const hoursLabel = lang === 'uz' ? 'Har kuni' : 'Ежедневно';
  const routeUrl = `https://www.google.com/maps/dir/?api=1&destination=${b.coords[0]},${b.coords[1]}`;

  return `
    <div style="padding: 16px 18px 16px 18px; font-family: inherit;">
      <div style="display:inline-block; padding: 3px 10px; border-radius: 999px; background: #F9E4E8; color: #D4728A; font-size: 10px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 8px;">
        ${district}
      </div>
      <div style="font-family: var(--font-serif), Georgia, serif; font-size: 19px; font-weight: 500; line-height: 1.2; margin-bottom: 6px;">
        ${name}
      </div>
      <div style="font-size: 13px; opacity: 0.85; line-height: 1.45; margin-bottom: 6px;">
        ${address}
      </div>
      <div style="font-size: 12px; opacity: 0.72; margin-bottom: 12px;">
        ${hoursLabel}: ${b.hours} · ${b.phone}
      </div>
      <a
        href="${routeUrl}"
        target="_blank"
        rel="noopener noreferrer"
        style="display:inline-flex; align-items:center; justify-content:center; width:100%; padding: 9px 14px; border-radius: 999px; background: #D4728A; color: #FFFFFF; font-size: 12px; font-weight: 600; text-decoration: none; letter-spacing: 0.02em; transition: background 0.2s ease;"
        onmouseover="this.style.background='#BC5D75'"
        onmouseout="this.style.background='#D4728A'"
      >
        ${routeLabel} ↗
      </a>
    </div>
  `;
}

export default function TashkentMapCanvas({
  boutiques,
  activeId,
  onSelect,
  lang,
}: TashkentMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const isFirstMount = useRef(true);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initial = boutiques.find((b) => b.id === activeId) || boutiques[0];

    const map = L.map(containerRef.current, {
      center: initial ? initial.coords : [41.3111, 69.2797],
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    boutiques.forEach((b) => {
      const marker = L.marker(b.coords, {
        icon: createVelvetPin(b.id === activeId),
      }).addTo(map);

      marker.bindPopup(buildPopupHtml(b, lang), {
        maxWidth: 270,
        className: 'velvet-leaflet-popup',
      });

      marker.on('click', () => {
        onSelect(b.id);
      });

      markersRef.current.set(b.id, marker);
    });

    mapRef.current = map;

    // Fit all 3 boutiques nicely on initial load, then open the first boutique popup gently
    const bounds = L.latLngBounds(boutiques.map((b) => b.coords));
    map.fitBounds(bounds, { padding: [56, 56], maxZoom: 13 });

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update popup language when lang changes
  useEffect(() => {
    boutiques.forEach((b) => {
      const marker = markersRef.current.get(b.id);
      if (marker) {
        marker.setPopupContent(buildPopupHtml(b, lang));
      }
    });
  }, [boutiques, lang]);

  // Smooth flyTo and marker highlight when activeId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    boutiques.forEach((b) => {
      const marker = markersRef.current.get(b.id);
      if (marker) {
        marker.setIcon(createVelvetPin(b.id === activeId));
      }
    });

    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const target = boutiques.find((b) => b.id === activeId);
    const targetMarker = markersRef.current.get(activeId);
    if (target && targetMarker) {
      map.flyTo(target.coords, 14, {
        duration: 1.1,
        easeLinearity: 0.25,
      });
      targetMarker.openPopup();
    }
  }, [activeId, boutiques]);

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[520px] rounded-[24px] overflow-hidden border border-velvet-border shadow-[0_12px_32px_rgba(212,114,138,0.08)]">
      <div ref={containerRef} className="velvet-leaflet-map w-full h-full" />
      {/* Subtle milky-pink veil for seamless Velvet aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[400] bg-[#FDF2F4]/20 mix-blend-multiply"
      />
    </div>
  );
}
