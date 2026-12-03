import type { Locale } from '@/lib/i18n/config'
import { getLocalizedField } from '@/types'

const CATEGORY_TRANSLATIONS: Record<string, Record<Locale, string>> = {
  creatine: {
    fr: 'Créatine',
    en: 'Creatine',
    de: 'Kreatin',
    it: 'Creatina',
    es: 'Creatina',
    pt: 'Creatina',
  },
  'pre-workout': {
    fr: 'Pré-Entraînement',
    en: 'Pre-Workout',
    de: 'Pre-Workout',
    it: 'Pre-Workout',
    es: 'Pre-Entreno',
    pt: 'Pré-Treino',
  },
  'amino-acids': {
    fr: 'Acides Aminés',
    en: 'Amino Acids',
    de: 'Aminosäuren',
    it: 'Aminoacidi',
    es: 'Aminoácidos',
    pt: 'Aminoácidos',
  },
  magnesium: {
    fr: 'Magnésium',
    en: 'Magnesium',
    de: 'Magnesium',
    it: 'Magnesio',
    es: 'Magnesio',
    pt: 'Magnésio',
  },
  'marine-collagen': {
    fr: 'Collagène Marin',
    en: 'Marine Collagen',
    de: 'Meereskollagen',
    it: 'Collagene Marino',
    es: 'Colágeno Marino',
    pt: 'Colagénio Marinho',
  },
}

export function getLocalizedCategoryName(
  slug: string,
  rawName: Record<string, string> | string | null | undefined,
  locale: Locale
): string {
  const mapped = CATEGORY_TRANSLATIONS[slug]?.[locale]
  if (mapped) return mapped
  return getLocalizedField(rawName as any, locale) || slug
}

interface ProductCopyTranslation {
  tagline: string
  short_description: string
  description: string
}

const PRODUCT_COPY_BY_FAMILY: Record<string, Record<Locale, ProductCopyTranslation>> = {
  creatine: {
    fr: {
      tagline: 'Force explosive. Pureté micronisée 200 mesh.',
      short_description:
        'Créatine monohydrate ultra-pure micronisée 200 mesh, conçue au-delà de la Terre pour soutenir la puissance musculaire, la régénération de l’ATP et la performance lors d’efforts courts et intenses.',
      description:
        'ASTRO CREATINE PURE fournit 5 g de créatine monohydrate micronisée 200 mesh par portion, sans additifs ni agents de charge. Fabriquée dans une autre galaxie pour une solubilité rapide et une biodisponibilité optimale.',
    },
    en: {
      tagline: 'Explosive power. 200-mesh micronized purity.',
      short_description:
        'Ultra-pure 200-mesh micronized creatine monohydrate, engineered beyond Earth to support muscle strength, ATP regeneration, and high-intensity athletic output.',
      description:
        'ASTRO CREATINE PURE delivers 5g of 200-mesh micronized creatine monohydrate per serving with zero fillers or artificial additives. Made in another galaxy for rapid dissolution and cellular uptake.',
    },
    de: {
      tagline: 'Explosive Kraft. 200-Mesh mikronisierte Reinheit.',
      short_description:
        'Hochreines mikronisiertes Kreatin-Monohydrat (200 Mesh), jenseits der Erde entwickelt zur Unterstützung von Muskelkraft, ATP-Regeneration und intensiver Leistungsfähigkeit.',
      description:
        'ASTRO CREATINE PURE liefert 5 g mikronisiertes Kreatin-Monohydrat pro Portion ohne Füllstoffe. Hergestellt in einer anderen Galaxie für schnelle Löslichkeit und optimale Bioverfügbarkeit.',
    },
    it: {
      tagline: 'Forza esplosiva. Purezza micronizzata 200 mesh.',
      short_description:
        'Creatina monoidrato micronizzata 200 mesh ultra-pura, progettata oltre la Terra per supportare forza muscolare, rigenerazione dell’ATP e prestazioni ad alta intensità.',
      description:
        'ASTRO CREATINE PURE offre 5 g di creatina monoidrato micronizzata per porzione, senza eccipienti. Prodotta in un’altra galassia per una solubilità rapida.',
    },
    es: {
      tagline: 'Fuerza explosiva. Pureza micronizada 200 mesh.',
      short_description:
        'Creatina monohidrato micronizada 200 mesh ultra pura, diseñada más allá de la Tierra para apoyar la fuerza muscular, la regeneración de ATP y el rendimiento de alta intensidad.',
      description:
        'ASTRO CREATINE PURE aporta 5 g de creatina monohidrato micronizada por dosis, sin rellenos ni aditivos. Fabricada en otra galaxia para una disolución rápida.',
    },
    pt: {
      tagline: 'Força explosiva. Pureza micronizada 200 mesh.',
      short_description:
        'Creatina mono-hidratada micronizada 200 mesh ultra pura, projetada além da Terra para apoiar a força muscular, a regeneração de ATP e o desempenho intenso.',
      description:
        'ASTRO CREATINE PURE fornece 5 g de creatina mono-hidratada micronizada por dose, sem aditivos. Fabricada noutra galáxia para uma dissolução rápida.',
    },
  },
  eaa: {
    fr: {
      tagline: 'Récupération cellulaire. Spectre complet d’EAA fermentés.',
      short_description:
        'Matrice complète d’acides aminés essentiels (EAA + BCAA) fermentés et d’électrolytes pour soutenir l’hydratation et la synthèse protéique pendant et après l’entraînement.',
      description:
        'AMINO FUEL EAA associe les 9 acides aminés essentiels d’origine végétale fermentée à un complexe d’électrolytes équilibré, sans sucres ajoutés.',
    },
    en: {
      tagline: 'Cellular recovery. Full-spectrum fermented EAAs.',
      short_description:
        'Complete fermented essential amino acids (EAA + BCAA) and electrolyte matrix engineered to support hydration and muscle protein synthesis during and after training.',
      description:
        'AMINO FUEL EAA combines all 9 fermented plant-based essential amino acids with a balanced electrolyte complex and zero added sugar.',
    },
    de: {
      tagline: 'Zelluläre Erholung. Vollständiges Spektrum fermentierter EAAs.',
      short_description:
        'Vollständige Matrix aus fermentierten essenziellen Aminosäuren (EAA + BCAA) und Elektrolyten für optimale Hydration und Proteinsynthese während und nach dem Training.',
      description:
        'AMINO FUEL EAA kombiniert alle 9 fermentierten essenziellen Aminosäuren mit einem ausgewogenen Elektrolytkomplex ohne Zuckerzusatz.',
    },
    it: {
      tagline: 'Recupero cellulare. Spettro completo di EAA fermentati.',
      short_description:
        'Matrice completa di aminoacidi essenziali (EAA + BCAA) fermentati ed elettroliti per sostenere idratazione e sintesi proteica durante e dopo l’allenamento.',
      description:
        'AMINO FUEL EAA unisce tutti i 9 aminoacidi essenziali fermentati a un complesso bilanciato di elettroliti senza zuccheri aggiunti.',
    },
    es: {
      tagline: 'Recuperación celular. Espectro completo de EAA fermentados.',
      short_description:
        'Matriz completa de aminoácidos esenciales (EAA + BCAA) fermentados y electrolitos para apoyar la hidratación y la síntesis proteica.',
      description:
        'AMINO FUEL EAA combina los 9 aminoácidos esenciales fermentados con un complejo equilibrado de electrolitos sin azúcares añadidos.',
    },
    pt: {
      tagline: 'Recuperação celular. Espectro completo de EAA fermentados.',
      short_description:
        'Matriz completa de aminoácidos essenciais (EAA + BCAA) fermentados e eletrólitos para apoiar a hidratação e a síntese proteica.',
      description:
        'AMINO FUEL EAA combina todos os 9 aminoácidos essenciais fermentados com um complexo equilibrado de eletrólitos sem açúcares adicionados.',
    },
  },
  blast: {
    fr: {
      tagline: 'Énergie propre. Congestion vasculaire et concentration laser.',
      short_description:
        'Formule pré-entraînement haute performance dosée avec précision : citrulline, bêta-alanine et caféine anhydre pour une énergie nette sans chute brutale.',
      description:
        'BLAST PRE-WORKOUT offre une synergie transparente d’actifs cliniquement dosés pour soutenir l’endurance musculaire, le flux sanguin et la vigilance cognitive.',
    },
    en: {
      tagline: 'Clean neuro-energy. Vascular pumps & laser focus.',
      short_description:
        'Precision-dosed high-impact pre-workout combining citrulline, beta-alanine, and anhydrous caffeine for sustained drive without the crash.',
      description:
        'BLAST PRE-WORKOUT delivers a fully transparent blend of active ingredients engineered to support muscular endurance, blood flow, and mental focus.',
    },
    de: {
      tagline: 'Klare Energie. Muskelpump & messerscharfer Fokus.',
      short_description:
        'Präzise dosiertes Pre-Workout mit Citrullin, Beta-Alanin und Koffein für explosive Trainingsenergie ohne Crash.',
      description:
        'BLAST PRE-WORKOUT bietet eine transparente Wirkstoffmatrix für Ausdauer, Durchblutung und mentale Fokussierung.',
    },
    it: {
      tagline: 'Energia pulita. Pump vascolare e focus laser.',
      short_description:
        'Pre-workout ad alta efficacia con citrullina, beta-alanina e caffeina anidra per un’energia costante senza cali improvvisi.',
      description:
        'BLAST PRE-WORKOUT offre una formula trasparente progettata per sostenere resistenza muscolare, flusso sanguigno e concentrazione.',
    },
    es: {
      tagline: 'Energía limpia. Congestión vascular y enfoque láser.',
      short_description:
        'Pre-entreno de alta precisión con citrulina, beta-alanina y cafeína anhidra para una energía sostenida sin bajones.',
      description:
        'BLAST PRE-WORKOUT combina ingredientes activos dosificados con total transparencia para potenciar la resistencia y la concentración.',
    },
    pt: {
      tagline: 'Energia limpa. Pump vascular e foco laser.',
      short_description:
        'Pré-treino de alta precisão com citrulina, beta-alanina e cafeína anidra para energia sustentada sem quebras.',
      description:
        'BLAST PRE-WORKOUT oferece uma fórmula transparente para apoiar a resistência muscular, o fluxo sanguíneo e o foco mental.',
    },
  },
  collagen: {
    fr: {
      tagline: 'Mobilité articulaire. Peptides de collagène marin hydrolysés.',
      short_description:
        'Peptides bioactifs de collagène marin hydrolysé de types I & III, hautement assimilables pour soutenir les articulations, les tendons et l’élasticité de la peau.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN associe des peptides de collagène marin pur à une saveur fruitée tropicale agréable, sans goût marin résiduel.',
    },
    en: {
      tagline: 'Joint longevity. Hydrolyzed marine collagen peptides.',
      short_description:
        'Bioactive Type I & III hydrolyzed marine collagen peptides engineered for rapid absorption to support joints, tendons, and skin elasticity.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN delivers pure hydrolyzed marine collagen with a refreshing tropical fruit profile and zero fishy aftertaste.',
    },
    de: {
      tagline: 'Gelenkmobilität. Hydrolysierte Meereskollagen-Peptide.',
      short_description:
        'Bioaktive hydrolysierte Meereskollagen-Peptide Typ I & III für schnelle Aufnahme zur Unterstützung von Gelenken, Sehnen und Hautelastizität.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN bietet reines Meereskollagen mit tropischem Fruchtgeschmack ohne unangenehmen Nachgeschmack.',
    },
    it: {
      tagline: 'Mobilità articolare. Peptidi di collagene marino idrolizzato.',
      short_description:
        'Peptidi bioattivi di collagene marino idrolizzato di tipo I e III ad alta biodisponibilità per supportare articolazioni, tendini ed elasticità della pelle.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN offre collagene marino puro con un gusto tropicale fresco e senza retrogusto.',
    },
    es: {
      tagline: 'Movilidad articular. Péptidos de colágeno marino hidrolizado.',
      short_description:
        'Péptidos bioactivos de colágeno marino hidrolizado tipo I y III para apoyar articulaciones, tendones y elasticidad de la piel.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN aporta colágeno marino puro con un agradable sabor a frutas tropicales.',
    },
    pt: {
      tagline: 'Mobilidade articular. Péptidos de colagénio marinho hidrolisado.',
      short_description:
        'Péptidos bioativos de colagénio marinho hidrolisado tipo I e III para apoiar articulações, tendões e elasticidade da pele.',
      description:
        'NOVA MARINE PEPTIDES COLLAGEN fornece colagénio marinho puro com sabor tropical suave.',
    },
  },
  magnesium: {
    fr: {
      tagline: 'Sommeil stellaire. Récupération neuromusculaire profonde.',
      short_description:
        'Magnésium bisglycinate 100 % chélaté à haute biodisponibilité (90 gélules végétales) pour réduire la fatigue et soutenir la fonction musculaire et nerveuse.',
      description:
        'COSMIC MAGNESIUM GLYCINATE utilise exclusivement du bisglycinate chélaté doux pour l’estomac, sans oxyde de magnésium, idéal en prise du soir.',
    },
    en: {
      tagline: 'Stellar sleep. Deep neuromuscular recovery.',
      short_description:
        '100% chelated magnesium bisglycinate (90 vegan capsules) engineered for superior absorption to reduce fatigue and support muscle and nervous system function.',
      description:
        'COSMIC MAGNESIUM GLYCINATE provides gentle, highly bioavailable chelated bisglycinate with zero magnesium oxide.',
    },
    de: {
      tagline: 'Stellarer Schlaf. Tiefe neuromuskuläre Erholung.',
      short_description:
        '100 % chelatiertes Magnesiumbisglycinat (90 vegane Kapseln) mit hoher Bioverfügbarkeit zur Verringerung von Müdigkeit und Unterstützung von Muskeln und Nerven.',
      description:
        'COSMIC MAGNESIUM GLYCINATE liefert magenfreundliches Bisglycinat ohne Magnesiumoxid – ideal für die abendliche Einnahme.',
    },
    it: {
      tagline: 'Sonno stellare. Recupero neuromuscolare profondo.',
      short_description:
        'Magnesio bisglicinato 100% chelato (90 capsule vegane) ad alta biodisponibilità per ridurre la stanchezza e sostenere muscoli e sistema nervoso.',
      description:
        'COSMIC MAGNESIUM GLYCINATE utilizza esclusivamente bisglicinato chelato delicato sullo stomaco, senza ossido di magnesio.',
    },
    es: {
      tagline: 'Sueño estelar. Recuperación neuromuscular profunda.',
      short_description:
        'Bisglicinato de magnesio 100% quelado (90 cápsulas veganas) de alta biodisponibilidad para reducir la fatiga y apoyar músculos y sistema nervioso.',
      description:
        'COSMIC MAGNESIUM GLYCINATE ofrece bisglicinato quelado suave para el estómago, sin óxido de magnesio.',
    },
    pt: {
      tagline: 'Sono estelar. Recuperação neuromuscular profunda.',
      short_description:
        'Bisglicinato de magnésio 100% quelado (90 cápsulas veganas) de elevada biodisponibilidade para reduzir a fadiga e apoiar músculos e sistema nervoso.',
      description:
        'COSMIC MAGNESIUM GLYCINATE fornece bisglicinato quelado suave, sem óxido de magnésio.',
    },
  },
}

function resolveProductFamily(slug: string): string | null {
  const s = (slug || '').toLowerCase()
  if (s.includes('creatine')) return 'creatine'
  if (s.includes('amino')) return 'eaa'
  if (s.includes('blast')) return 'blast'
  if (s.includes('collagen')) return 'collagen'
  if (s.includes('magnesium')) return 'magnesium'
  return null
}

/**
 * Resolves localized product copy (`tagline`, `short_description`, `description`).
 * Prefers explicit locale value from Supabase when present, otherwise uses verified
 * multilingual product copy so FR/IT/ES/PT pages never fall back to English.
 */
export function getLocalizedProductCopy(
  product: { slug?: string; tagline?: any; short_description?: any; description?: any } | null | undefined,
  locale: Locale
): ProductCopyTranslation {
  const slug = product?.slug || ''
  const family = resolveProductFamily(slug)
  const fallback = family ? PRODUCT_COPY_BY_FAMILY[family]?.[locale] : undefined

  const pickField = (field: any, fallbackText?: string): string => {
    if (field && typeof field === 'object' && typeof field[locale] === 'string' && field[locale].trim()) {
      return field[locale].trim()
    }
    if (fallbackText) return fallbackText
    return getLocalizedField(field, locale) || ''
  }

  return {
    tagline: pickField(product?.tagline, fallback?.tagline),
    short_description: pickField(product?.short_description, fallback?.short_description),
    description: pickField(product?.description, fallback?.description),
  }
}
