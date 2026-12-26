'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { MapPin, Clock, Phone, Navigation } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import type { BoutiqueLocation } from './TashkentMapCanvas';

const TashkentMapCanvas = dynamic(() => import('./TashkentMapCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] sm:h-[440px] lg:h-[520px] rounded-[24px] border border-velvet-border bg-white/80 backdrop-blur-md flex items-center justify-center shadow-[0_12px_32px_rgba(212,114,138,0.08)]">
      <div className="flex flex-col items-center gap-2 text-velvet-muted text-sm">
        <span className="w-6 h-6 rounded-full border-2 border-velvet-border border-t-velvet-plum animate-spin" />
        <span>Загрузка карты Ташкента…</span>
      </div>
    </div>
  ),
});

const TASHKENT_BOUTIQUES: BoutiqueLocation[] = [
  {
    id: 'yunusabad',
    districtRu: 'Юнусабадский район',
    districtUz: 'Yunusobod tumani',
    nameRu: 'Velvet · Амира Темура',
    nameUz: 'Velvet · Amir Temur',
    addressRu: 'ул. Амира Темура, 107Б, Ташкент',
    addressUz: 'Amir Temur ko‘chasi, 107B, Toshkent',
    landmarkRu: 'Ориентир: рядом с International Hotel Tashkent',
    landmarkUz: 'Mo‘ljal: International Hotel Tashkent yonida',
    hours: '09:00–22:00',
    phone: '+998 (71) 200-44-01',
    coords: [41.3455, 69.2845],
  },
  {
    id: 'yakkasaray',
    districtRu: 'Яккасарайский район',
    districtUz: 'Yakkasaroy tumani',
    nameRu: 'Velvet · Шота Руставели',
    nameUz: 'Velvet · Shota Rustaveli',
    addressRu: 'ул. Шота Руставели, 22, Ташкент',
    addressUz: 'Shota Rustaveli ko‘chasi, 22, Toshkent',
    landmarkRu: 'Ориентир: Grand Mir Hotel / сквер',
    landmarkUz: 'Mo‘ljal: Grand Mir Hotel / xiyobon',
    hours: '09:00–22:00',
    phone: '+998 (71) 200-44-02',
    coords: [41.2858, 69.2591],
  },
  {
    id: 'mirzo-ulugbek',
    districtRu: 'Мирзо-Улугбекский район',
    districtUz: 'Mirzo Ulug‘bek tumani',
    nameRu: 'Velvet · Мустакиллик',
    nameUz: 'Velvet · Mustaqillik',
    addressRu: 'пр-т Мустакиллик, 75, Ташкент',
    addressUz: 'Mustaqillik shoh ko‘chasi, 75, Toshkent',
    landmarkRu: 'Ориентир: м. Хамид Алимджан / Дархан',
    landmarkUz: 'Mo‘ljal: Hamid Olimjon metrosi / Darxon',
    hours: '09:00–22:00',
    phone: '+998 (71) 200-44-03',
    coords: [41.3264, 69.3285],
  },
];

export function BoutiquesSection() {
  const { lang } = usePreferences();
  const [activeId, setActiveId] = useState<string>(TASHKENT_BOUTIQUES[0].id);

  return (
    <section id="boutiques" className="py-16 md:py-24 border-t border-velvet-border/70 relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 md:mb-12"
        >
          <div className="inline-flex items-center gap-3 mb-3">
            <span className="h-[1px] w-6 bg-velvet-plum" />
            <p className="text-[11px] uppercase tracking-[0.26em] text-velvet-plum font-semibold">
              {lang === 'uz' ? 'Toshkent · 3 ta manzil' : 'Ташкент · 3 адреса'}
            </p>
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2 className="font-serif text-[36px] md:text-[46px] leading-[1.08] tracking-tight font-medium text-velvet-ink">
              {lang === 'uz' ? 'Toshkentdagi butiklarimiz' : 'Наши бутики в Ташкенте'}
            </h2>
            <p className="text-[15px] text-velvet-muted max-w-md leading-relaxed">
              {lang === 'uz'
                ? 'Istalgan butikni tanlang — xarita avtomatik tarzda manzilga o‘tadi va marshrutni ochadi.'
                : 'Выберите удобный салон — карта плавно покажет расположение бутика и поможет построить маршрут.'}
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
          {/* Left: Boutique Cards */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {TASHKENT_BOUTIQUES.map((b) => {
              const isActive = b.id === activeId;
              const district = lang === 'uz' ? b.districtUz : b.districtRu;
              const name = lang === 'uz' ? b.nameUz : b.nameRu;
              const address = lang === 'uz' ? b.addressUz : b.addressRu;
              const landmark = lang === 'uz' ? b.landmarkUz : b.landmarkRu;
              const routeUrl = `https://www.google.com/maps/dir/?api=1&destination=${b.coords[0]},${b.coords[1]}`;

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveId(b.id)}
                  className={`w-full flex-1 text-left rounded-[22px] p-5 transition-all duration-300 border backdrop-blur-md flex flex-col justify-between ${
                    isActive
                      ? 'bg-white border-velvet-plum shadow-[0_12px_32px_rgba(212,114,138,0.16)] ring-1 ring-velvet-plum/20'
                      : 'bg-white/80 border-velvet-border hover:border-velvet-mist shadow-[0_12px_32px_rgba(212,114,138,0.06)] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-colors ${
                        isActive
                          ? 'bg-velvet-plum text-white'
                          : 'bg-velvet-milk text-velvet-plum'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      {district}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] text-velvet-muted tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-velvet-plum" />
                      {b.hours}
                    </span>
                  </div>

                  <h3 className="font-serif text-[22px] font-medium text-velvet-ink leading-snug mb-1">
                    {name}
                  </h3>
                  <p className="text-[14px] text-velvet-ink/90 leading-relaxed">{address}</p>
                  <p className="text-[12px] text-velvet-muted mt-0.5">{landmark}</p>

                  <div className="mt-4 pt-3.5 border-t border-velvet-border flex items-center justify-between gap-3 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 text-velvet-muted tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-velvet-plum" />
                      {b.phone}
                    </span>
                    <a
                      href={routeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-velvet-plum hover:text-velvet-plum-dark transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {lang === 'uz' ? 'Marshrut' : 'Маршрут'}
                    </a>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Interactive Styled Leaflet Map — exact height match with left cards */}
          <div className="lg:col-span-7 flex flex-col">
            <TashkentMapCanvas
              boutiques={TASHKENT_BOUTIQUES}
              activeId={activeId}
              onSelect={setActiveId}
              lang={lang}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
