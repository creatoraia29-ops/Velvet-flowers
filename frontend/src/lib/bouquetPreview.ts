import type { CustomBouquetConfig } from './types';

export interface BouquetPreviewMatch {
  imageUrl: string;
  captionRu: string;
  captionUz: string;
  /** Subtle editorial color grading that matches the chosen palette */
  filterStyle: string;
  /** Subtle tinted studio rim overlay matching the chosen palette */
  tintGradient: string;
}

/**
 * Resolves the exact curated bouquet photograph & editorial styling
 * matching the client's chosen flower mix, color palette, wrapping, and add-ons.
 */
export function resolveBouquetPreview(config: CustomBouquetConfig): BouquetPreviewMatch {
  const { rose, peony, tulip, lavender } = config.stems;
  const total = rose + peony + tulip + lavender;
  const activeTypes = [rose > 0, peony > 0, tulip > 0, lavender > 0].filter(Boolean).length;
  const hasEucalyptus = config.extras.includes('eucalyptus');
  const hasGypsophila = config.extras.includes('gypsophila');

  // Subtle editorial grading per palette so palette switches are always visibly distinct
  const paletteStyle: Record<
    CustomBouquetConfig['palette'],
    { filter: string; tint: string }
  > = {
    lavender: {
      filter: 'saturate(1.04) contrast(1.02)',
      tint: 'linear-gradient(180deg, rgba(154,186,126,0.10) 0%, rgba(207,144,163,0.12) 100%)',
    },
    milk: {
      filter: 'brightness(1.04) saturate(0.86) contrast(1.01)',
      tint: 'linear-gradient(180deg, rgba(252,249,247,0.14) 0%, rgba(232,238,224,0.08) 100%)',
    },
    powder: {
      filter: 'sepia(0.10) saturate(1.06) contrast(1.02)',
      tint: 'linear-gradient(180deg, rgba(207,144,163,0.16) 0%, rgba(142,107,88,0.16) 100%)',
    },
  };

  const pStyle = paletteStyle[config.palette];

  if (total === 0) {
    return {
      imageUrl: '/images/bouquets/brume-d-iris.jpg',
      captionRu: 'Основа букета — выберите цветы справа',
      captionUz: 'Guldasta asosi — o‘ng tomondan gullarni tanlang',
      filterStyle: 'grayscale(0.25) brightness(0.95)',
      tintGradient: pStyle.tint,
    };
  }

  // 1. Mixed bouquet (2+ distinct flower species with balanced presence)
  const maxStem = Math.max(rose, peony, tulip, lavender);
  const isMixed = activeTypes >= 2 && maxStem / total < 0.72;

  if (isMixed) {
    if (hasGypsophila) {
      return {
        imageUrl: '/images/bouquets/poudre-de-soie.jpg',
        captionRu: 'Авторский микс с облачком гипсофилы',
        captionUz: 'Gipsofila buluti bilan mualliflik miks',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    if (config.palette === 'milk') {
      return {
        imageUrl: config.wrap === 'silk' ? '/images/bouquets/matin-en-provence.jpg' : '/images/bouquets/brume-d-iris.jpg',
        captionRu:
          config.wrap === 'silk'
            ? 'Молочный микс с шёлковой лентой'
            : 'Молочный микс в матовой кальке',
        captionUz:
          config.wrap === 'silk'
            ? 'Ipak lentali sutli oq miks'
            : 'Mat kalkadagi sutli oq miks',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    if (hasEucalyptus && config.wrap === 'tracing') {
      return {
        imageUrl: '/images/bouquets/variants/mixed-kraft.jpg',
        captionRu: 'Авторский микс с эвкалиптом в матовой упаковке',
        captionUz: 'Evkaliptli mualliflik miks (mat qadoqda)',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    if (config.wrap === 'silk') {
      return {
        imageUrl: '/images/bouquets/matin-en-provence.jpg',
        captionRu: 'Авторский микс, перевязанный шёлковой лентой',
        captionUz: 'Ipak lenta bilan bog‘langan mualliflik miks',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    return {
      imageUrl: '/images/bouquets/velours-de-nuit.jpg',
      captionRu: 'Сложный авторский микс в дизайнерской кальке',
      captionUz: 'Dizaynerlik kalkasidagi mualliflik miks',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  // 2. Peony-dominant variations
  if (peony === maxStem) {
    if (config.palette === 'milk') {
      return {
        imageUrl: '/images/bouquets/nuage-blanc.jpg',
        captionRu: 'Молочно-белые пионы Velvet',
        captionUz: 'Sutli oq Velvet pionlari',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    if (config.palette === 'powder') {
      return {
        imageUrl: '/images/bouquets/variants/peony-pink.jpg',
        captionRu: 'Пышные пудрово-розовые пионы',
        captionUz: 'Pudra-pushti hashamatli pionlar',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    return {
      imageUrl: config.wrap === 'silk' ? '/images/bouquets/etoile-d-ivoire.jpg' : '/images/bouquets/velours-de-nuit.jpg',
      captionRu:
        config.wrap === 'silk'
          ? 'Воздушные пионы с шёлковой лентой'
          : 'Воздушные пионы в матовой кальке',
      captionUz:
        config.wrap === 'silk'
          ? 'Ipak lentali yumshoq pionlar'
          : 'Mat kalkadagi yumshoq pionlar',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  // 3. Tulip-dominant variations
  if (tulip === maxStem) {
    if (config.palette === 'milk') {
      return {
        imageUrl: '/images/bouquets/variants/tulip-white.jpg',
        captionRu: 'Белоснежные тюльпаны Velvet',
        captionUz: 'Oppoq Velvet lolalari',
        filterStyle: pStyle.filter,
        tintGradient: pStyle.tint,
      };
    }
    return {
      imageUrl: '/images/bouquets/lavande-royale.jpg',
      captionRu: 'Нежно-розовые тюльпаны в матовой кальке',
      captionUz: 'Mat kalkadagi nafis pushti lolalar',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  // 4. Lavender-dominant variations
  if (lavender === maxStem) {
    return {
      imageUrl:
        config.wrap === 'silk'
          ? '/images/bouquets/matin-en-provence.jpg'
          : '/images/bouquets/variants/lavender-bouquet.jpg',
      captionRu:
        config.wrap === 'silk'
          ? 'Французская лаванда и зелень с шёлковой лентой'
          : 'Ароматный букет французской лаванды',
      captionUz:
        config.wrap === 'silk'
          ? 'Ipak lentali fransuz lavandasi va ko‘katlar'
          : 'Xushbo‘y fransuz lavandasi guldastasi',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  // 5. Rose-dominant variations
  if (config.palette === 'milk') {
    return {
      imageUrl: config.wrap === 'silk' ? '/images/bouquets/nuage-blanc.jpg' : '/images/bouquets/brume-d-iris.jpg',
      captionRu:
        config.wrap === 'silk'
          ? 'Молочные садовые розы с шёлковой лентой'
          : 'Молочные садовые розы в матовой кальке',
      captionUz:
        config.wrap === 'silk'
          ? 'Ipak lentali sutli bog‘ atirgullari'
          : 'Mat kalkadagi sutli bog‘ atirgullari',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  if (hasGypsophila || config.wrap === 'silk') {
    return {
      imageUrl: '/images/bouquets/poudre-de-soie.jpg',
      captionRu: hasGypsophila
        ? 'Пудровые розы с облачком гипсофилы и шёлковой лентой'
        : 'Пудровые садовые розы с шёлковой лентой',
      captionUz: hasGypsophila
        ? 'Gipsofila va ipak lentali pudra atirgullari'
        : 'Ipak lentali pudra bog‘ atirgullari',
      filterStyle: pStyle.filter,
      tintGradient: pStyle.tint,
    };
  }

  return {
    imageUrl: '/images/bouquets/chanson-d-amour.jpg',
    captionRu: 'Садовые розы в фирменной матовой кальке',
    captionUz: 'Firma mat kalkasidagi bog‘ atirgullari',
    filterStyle: pStyle.filter,
    tintGradient: pStyle.tint,
  };
}
