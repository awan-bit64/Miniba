import type {
  ApprovalStatus,
  CraftMethod,
  Currency,
  FaqItem,
  GarmentType,
  Language,
  OrderProductionStatus,
  Product,
  TShirtColor,
  TShirtSide,
} from '../types';
import { convertFromTRY, DEFAULT_EXCHANGE_RATES } from '../utils/pricing';

export function trEnFr(lang: Language, tr: string, en: string, fr: string): string {
  if (lang === 'en') return en;
  if (lang === 'fr') return fr;
  return tr;
}

export function trEn(lang: Language, tr: string, en: string, fr?: string): string {
  if (lang === 'fr') return fr ?? en;
  return lang === 'en' ? en : tr;
}

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  tr: {
    'nav.home': 'Ana Sayfa',
    'nav.baby': 'Miniba Bebek',
    'nav.custom': 'Kişiye Özel Giyim',
    'nav.designer': 'Kendin Tasarla',
    'nav.ready': 'Hazır Tasarımlar',
    'nav.about': 'Hakkımızda',
    'nav.contact': 'İletişim',
    'nav.track': 'Sipariş Takip',
    'nav.admin': 'Yönetim Paneli',
    'cta.babyCollection': 'Bebek Koleksiyonunu Keşfet',
    'cta.designOwn': 'Kendi Tasarımını Oluştur',
    'cta.startDesign': 'Tasarımına Başla',
    'cta.addToCart': 'Sepete Ekle',
    'cta.customize': 'Bu Tasarımı Özelleştir',
    'cta.checkout': 'Siparişi Tamamla',
    'section.shopByCategory': 'İki Koleksiyon, Tek Atölye Anlayışı',
    'section.babyCollection': 'Miniba Bebek Koleksiyonu',
    'section.popularDesigns': 'Popüler Kişiye Özel Tasarımlar',
    'section.howItWorks': 'Nasıl Çalışır?',
    'section.whyMiniba': 'Neden Miniba Atelier?',
    'section.reviews': 'Müşteri Değerlendirmeleri',
    'section.instagram': 'Atölyeden Kareler',
    'designer.title': 'Tasarım Stüdyosu',
    'designer.front': 'Ön Yüz',
    'designer.back': 'Arka Yüz',
    'designer.leftArm': 'Sol Kol',
    'designer.rightArm': 'Sağ Kol',
    'designer.white': 'Beyaz',
    'designer.black': 'Siyah',
    'designer.seaBlue': 'Deniz Mavisi',
    'designer.red': 'Kırmızı',
    'designer.customColor': 'Özel Renk',
    'designer.addText': 'Metin',
    'designer.uploadImage': 'Kendi Görselin',
    'designer.libraryPictures': 'Atölye Galerisi',
    'designer.artwork': 'Çizim',
    'designer.templates': 'Şablon',
    'designer.fonts': 'Font',
    'designer.layers': 'Katman',
    'cart.title': 'Alışveriş Sepeti',
    'cart.empty': 'Sepetiniz şu an boş.',
    'search.placeholder': 'Uyku seti, müslin battaniye, hoodie, tişört ara...',
  },
  en: {
    'nav.home': 'Home',
    'nav.baby': 'Miniba Baby',
    'nav.custom': 'Custom Apparel',
    'nav.designer': 'Design Studio',
    'nav.ready': 'Ready Designs',
    'nav.about': 'About Us',
    'nav.contact': 'Contact',
    'nav.track': 'Track Order',
    'nav.admin': 'Admin',
    'cta.babyCollection': 'Explore Baby Collection',
    'cta.designOwn': 'Design Your Own Apparel',
    'cta.startDesign': 'Start Designing',
    'cta.addToCart': 'Add to Cart',
    'cta.customize': 'Customize This Design',
    'cta.checkout': 'Proceed to Checkout',
    'section.shopByCategory': 'Two Collections, One Atelier',
    'section.babyCollection': 'Miniba Baby Collection',
    'section.popularDesigns': 'Popular Personalized Designs',
    'section.howItWorks': 'How It Works',
    'section.whyMiniba': 'Why Miniba Atelier?',
    'section.reviews': 'Customer Reviews',
    'section.instagram': 'From the Atelier',
    'designer.title': 'Design Studio',
    'designer.front': 'Front',
    'designer.back': 'Back',
    'designer.leftArm': 'Left Arm',
    'designer.rightArm': 'Right Arm',
    'designer.white': 'White',
    'designer.black': 'Black',
    'designer.seaBlue': 'Sea Blue',
    'designer.red': 'Red',
    'designer.customColor': 'Custom Color',
    'designer.addText': 'Text',
    'designer.uploadImage': 'Your Upload',
    'designer.libraryPictures': 'Our Library',
    'designer.artwork': 'Artwork',
    'designer.templates': 'Templates',
    'designer.fonts': 'Fonts',
    'designer.layers': 'Layers',
    'cart.title': 'Shopping Bag',
    'cart.empty': 'Your bag is currently empty.',
    'search.placeholder': 'Search sleep sets, muslin blankets, hoodies, tees...',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.baby': 'Miniba Bébé',
    'nav.custom': 'Vêtements Personnalisés',
    'nav.designer': 'Studio Créatif',
    'nav.ready': 'Modèles Prêts',
    'nav.about': 'À Propos',
    'nav.contact': 'Contact',
    'nav.track': 'Suivi Commande',
    'nav.admin': 'Administration',
    'cta.babyCollection': 'Découvrir Miniba Bébé',
    'cta.designOwn': 'Créer Votre Pièce',
    'cta.startDesign': 'Commencer à Créer',
    'cta.addToCart': 'Ajouter au Panier',
    'cta.customize': 'Personnaliser ce Modèle',
    'cta.checkout': 'Passer la Commande',
    'section.shopByCategory': 'Deux Collections, Un Seul Atelier',
    'section.babyCollection': 'Collection Miniba Bébé',
    'section.popularDesigns': 'Créations Personnalisées Populaires',
    'section.howItWorks': 'Comment ça marche ?',
    'section.whyMiniba': 'Pourquoi Miniba Atelier ?',
    'section.reviews': 'Avis Clients',
    'section.instagram': 'Dans l’Atelier',
    'designer.title': 'Studio de Création',
    'designer.front': 'Devant',
    'designer.back': 'Dos',
    'designer.leftArm': 'Manche Gauche',
    'designer.rightArm': 'Manche Droite',
    'designer.white': 'Blanc',
    'designer.black': 'Noir',
    'designer.seaBlue': 'Bleu Mer',
    'designer.red': 'Rouge',
    'designer.customColor': 'Couleur Sur Mesure',
    'designer.addText': 'Texte',
    'designer.uploadImage': 'Votre Image',
    'designer.libraryPictures': 'Notre Galerie',
    'designer.artwork': 'Motifs',
    'designer.templates': 'Modèles',
    'designer.fonts': 'Polices',
    'designer.layers': 'Calques',
    'cart.title': 'Panier',
    'cart.empty': 'Votre panier est actuellement vide.',
    'search.placeholder': 'Rechercher parures bébé, mousselines, sweats, hoodies...',
  },
};

export const PRODUCTION_STATUS_LABELS: Record<
  OrderProductionStatus,
  { tr: string; en: string; fr: string; step: number }
> = {
  new_order: { tr: 'Yeni Sipariş Alındı', en: 'New Order Received', fr: 'Nouvelle commande reçue', step: 1 },
  awaiting_approval: { tr: 'Atölye Tasarım Onayı Bekliyor', en: 'Awaiting Atelier Design Approval', fr: 'En attente de validation atelier', step: 2 },
  design_ready: { tr: 'Tasarım Dosyaları Hazır', en: 'Design Files Ready', fr: 'Fichiers de création prêts', step: 3 },
  payment_confirmed: { tr: 'Ödeme Onaylandı', en: 'Payment Confirmed', fr: 'Paiement confirmé', step: 4 },
  production_pending: { tr: 'Üretim Sırada', en: 'Production Pending', fr: 'En attente de production', step: 5 },
  printing: { tr: 'Baskı / Nakış Aşamasında', en: 'Pressing / Sewing in Progress', fr: 'Pressage / Broderie en cours', step: 6 },
  quality_control: { tr: 'Kalite Kontrol', en: 'Quality Control', fr: 'Contrôle qualité', step: 7 },
  shipped: { tr: 'Kargoya Verildi', en: 'Shipped', fr: 'Expédiée', step: 8 },
  delivered: { tr: 'Teslim Edildi', en: 'Delivered', fr: 'Livrée', step: 9 },
};

export const PRODUCTION_STATUS_ORDER: OrderProductionStatus[] = [
  'new_order',
  'awaiting_approval',
  'design_ready',
  'payment_confirmed',
  'production_pending',
  'printing',
  'quality_control',
  'shipped',
  'delivered',
];

export function localizeGarmentType(type: GarmentType | undefined, lang: Language): string {
  switch (type || 'tshirt') {
    case 'sweatshirt':
      return trEnFr(lang, 'Sweatshirt', 'Sweatshirt', 'Sweat-shirt');
    case 'hoodie':
      return trEnFr(lang, 'Hoodie (Kapüşonlu)', 'Hoodie', 'Sweat à capuche');
    default:
      return trEnFr(lang, 'Tişört', 'T-Shirt', 'T-Shirt');
  }
}

export function localizeCraftMethod(method: CraftMethod | undefined, lang: Language): string {
  if (method === 'sewing') {
    return trEnFr(lang, 'Dikiş / Nakış İşleme', 'Sewing / Embroidery', 'Couture / Broderie');
  }
  return trEnFr(lang, 'Pres Baskı', 'Heat Pressing', 'Pressage à chaud');
}

export function localizeColorLabel(
  color: TShirtColor | undefined,
  lang: Language,
  customHex?: string
): string {
  switch (color) {
    case 'black':
      return trEnFr(lang, 'Siyah', 'Black', 'Noir');
    case 'sea-blue':
      return trEnFr(lang, 'Deniz Mavisi', 'Sea Blue', 'Bleu Mer');
    case 'red':
      return trEnFr(lang, 'Kırmızı', 'Red', 'Rouge');
    case 'custom':
      return `${trEnFr(lang, 'Özel Renk', 'Custom Color', 'Couleur Sur Mesure')}${customHex ? ` (${customHex.toUpperCase()})` : ''}`;
    default:
      return trEnFr(lang, 'Beyaz', 'White', 'Blanc');
  }
}

export function localizeSideLabel(side: TShirtSide, lang: Language): string {
  switch (side) {
    case 'back':
      return trEnFr(lang, 'Arka Yüz', 'Back', 'Dos');
    case 'left-arm':
      return trEnFr(lang, 'Sol Kol', 'Left Arm', 'Manche Gauche');
    case 'right-arm':
      return trEnFr(lang, 'Sağ Kol', 'Right Arm', 'Manche Droite');
    default:
      return trEnFr(lang, 'Ön Yüz', 'Front', 'Devant');
  }
}

export function localizeApprovalStatus(status: ApprovalStatus | undefined, lang: Language): string {
  switch (status) {
    case 'pending_approval':
      return trEnFr(lang, 'Atölye Onayı Bekliyor', 'Pending Atelier Approval', 'En attente de validation');
    case 'approved':
      return trEnFr(lang, 'Atölye Tarafından Onaylandı', 'Approved by Atelier', 'Validé par l’atelier');
    case 'changes_requested':
      return trEnFr(lang, 'Revizyon İstendi', 'Changes Requested', 'Modifications demandées');
    default:
      return trEnFr(lang, 'Onay Gerektirmiyor', 'No Approval Needed', 'Sans validation requise');
  }
}

const CATEGORY_MAP: Record<string, { en: string; fr: string }> = {
  Tümü: { en: 'All', fr: 'Tout' },
  'Miniba Uyku Setleri': { en: 'Miniba Sleep Sets', fr: 'Parures de Lit Miniba' },
  'Müslin Battaniyeler': { en: 'Muslin Blankets', fr: 'Couvertures en Mousseline' },
  'Bebek Çarşafları': { en: 'Baby Crib Sheets', fr: 'Draps Bébé' },
  'Minimalist Tipografi': { en: 'Minimalist Typography', fr: 'Typographie Minimaliste' },
  'İsim & Baş Harf': { en: 'Names & Initials', fr: 'Prénoms & Initiales' },
  'Çift Tişörtleri': { en: 'Couple Apparel', fr: 'Duo & Couples' },
  'Doğum Günü': { en: 'Birthday', fr: 'Anniversaire' },
  'Aile Tasarımları': { en: 'Family Designs', fr: 'Créations Famille' },
  'Evcil Hayvan': { en: 'Pets', fr: 'Animaux' },
  'Esprili Sözler': { en: 'Playful Quotes', fr: 'Citations Ludiques' },
  'Kişiye Özel Hediyeler': { en: 'Personalized Gifts', fr: 'Cadeaux Personnalisés' },
  Botanik: { en: 'Botanical', fr: 'Botanique' },
  Bebek: { en: 'Nursery', fr: 'Bébé & Douceur' },
  Deniz: { en: 'Coastal', fr: 'Marin' },
  Sanat: { en: 'Artistic', fr: 'Artistique' },
  Minimalist: { en: 'Minimalist', fr: 'Minimaliste' },
  Aşk: { en: 'Love', fr: 'Amour' },
  Çiftler: { en: 'Couples', fr: 'Couples' },
  Aile: { en: 'Family', fr: 'Famille' },
  Hayvanlar: { en: 'Animals', fr: 'Animaux' },
  Esprili: { en: 'Playful', fr: 'Humour' },
  Motivasyon: { en: 'Motivational', fr: 'Inspiration' },
  Tipografi: { en: 'Typography', fr: 'Typographie' },
  Spor: { en: 'Sports', fr: 'Sport' },
  Müzik: { en: 'Music', fr: 'Musique' },
  Oyun: { en: 'Gaming', fr: 'Jeux' },
  Seyahat: { en: 'Travel', fr: 'Voyage' },
  Meslekler: { en: 'Occupations', fr: 'Métiers' },
  'Çocuk Tasarımları': { en: "Children's Designs", fr: 'Créations Enfants' },
};

const TEMPLATE_MAP: Record<
  string,
  { en: { name: string; description: string }; fr: { name: string; description: string } }
> = {
  'tpl-minimal-type': {
    en: {
      name: 'Minimalist Istanbul Typography',
      description: 'Timeless everyday styling with refined serif display and subtle atelier subtitle.',
    },
    fr: {
      name: 'Typographie Minimaliste Istanbul',
      description: 'Style intemporel alliant typographie serif délicate et signature d’atelier.',
    },
  },
  'tpl-monogram-initial': {
    en: {
      name: 'Personalized Initial & Name Monogram',
      description: 'Your custom initial framed inside minimalist atelier geometry with your full name.',
    },
    fr: {
      name: 'Monogramme Initiale & Prénom',
      description: 'Votre initiale encadrée dans une géométrie minimaliste avec votre nom complet.',
    },
  },
  'tpl-couples-date': {
    en: {
      name: 'Couples Custom Date & Names',
      description: 'Carry your milestone date and names in understated editorial typography.',
    },
    fr: {
      name: 'Duo Date & Prénoms Personnalisés',
      description: 'Portez votre date importante et vos prénoms dans une mise en page raffinée.',
    },
  },
  'tpl-birthday-vintage': {
    en: {
      name: 'Custom Birthday Edition',
      description: 'Celebratory curved typography personalized with birth year and custom note.',
    },
    fr: {
      name: 'Édition Anniversaire Sur Mesure',
      description: 'Typographie courbée festive personnalisée avec l’année de naissance.',
    },
  },
  'tpl-family-matching': {
    en: {
      name: 'Family Matching — Olive Branch',
      description: 'Natural olive-branch motif designed for coordinated family apparel sets.',
    },
    fr: {
      name: 'Duo Famille — Rameau d’Olivier',
      description: 'Motif botanique rameau d’olivier imaginé pour des ensembles familiaux assortis.',
    },
  },
  'tpl-pet-lover': {
    en: {
      name: 'Pet Lover Custom Name',
      description: 'Minimalist paw print illustration customized with your pet’s name.',
    },
    fr: {
      name: 'Amoureux des Animaux — Prénom',
      description: 'Illustration minimaliste personnalisée avec le nom de votre compagnon.',
    },
  },
  'tpl-funny-coffee': {
    en: {
      name: 'Coffee First, Everything Else Later',
      description: 'Playful morning statement pairing bold display lettering with handwritten script.',
    },
    fr: {
      name: 'D’abord le Café, le Reste Ensuite',
      description: 'Clin d’œil matinal mêlant lettrage éditorial et écriture manuscrite.',
    },
  },
  'tpl-gift-sun': {
    en: {
      name: 'Special Gift — Brighter Days',
      description: 'Warm rising-sun line art and thoughtful serif message ready to gift.',
    },
    fr: {
      name: 'Cadeau Spécial — Beaux Jours',
      description: 'Illustration soleil levant et message délicat prêt à offrir.',
    },
  },
};

const FAQ_MAP: Record<
  string,
  { en: { question: string; answer: string }; fr: { question: string; answer: string } }
> = {
  'faq-1': {
    en: {
      question: 'How do I add a picture from our library or upload my own?',
      answer:
        'In the Design Studio, you can pick ready botanical illustrations from our Atelier Picture Library for immediate production, or upload your own PNG, JPG, JPEG, or WebP file. Designs uploaded from your personal library are reviewed by our atelier team for approval before crafting.',
    },
    fr: {
      question: 'Comment ajouter une image de votre galerie ou importer la mienne ?',
      answer:
        'Dans le Studio Créatif, choisissez une illustration de notre Galerie Atelier pour une mise en production directe, ou importez votre propre fichier PNG, JPG, JPEG ou WebP. Les visuels personnels importés sont soumis à validation par notre atelier avant fabrication.',
    },
  },
  'faq-2': {
    en: {
      question: 'Can I design the front, back, and sleeves on T-shirts, sweatshirts, and hoodies?',
      answer:
        'Yes. Choose between T-Shirt, Sweatshirt, and Hoodie, then switch between Front, Back, Left Arm, and Right Arm to place custom text, library artwork, or uploaded images.',
    },
    fr: {
      question: 'Puis-je personnaliser le devant, le dos et les manches sur T-shirt, sweat et hoodie ?',
      answer:
        'Oui. Sélectionnez T-shirt, Sweat-shirt ou Sweat à capuche, puis basculez entre Devant, Dos, Manche Gauche et Manche Droite pour ajouter texte, illustrations ou images.',
    },
  },
  'faq-3': {
    en: {
      question: 'What is the difference between Pressing and Sewing?',
      answer:
        'Pressing uses high-definition textile heat transfer for crisp photographs and rich colors. Sewing (embroidery) stitches your design directly into the cotton fabric for a raised, heirloom tactile finish at a distinct craft rate.',
    },
    fr: {
      question: 'Quelle est la différence entre Pressage et Couture / Broderie ?',
      answer:
        'Le pressage utilise un transfert textile haute définition idéal pour les photos et nuances fines. La couture / broderie pique votre motif directement dans le coton pour un relief artisanal durable.',
    },
  },
  'faq-4': {
    en: {
      question: 'What is the return policy for custom designs and custom colors?',
      answer:
        'Under consumer protection regulations for personalized goods, bespoke apparel crafted with your custom design or custom-dyed color cannot be returned unless there is a production defect. In case of any defect, we provide free replacement or refund.',
    },
    fr: {
      question: 'Quelle est la politique de retour pour les pièces personnalisées ?',
      answer:
        'Les pièces confectionnées sur mesure (visuel personnalisé ou couleur sur mesure) ne sont ni reprises ni échangées sauf défaut de fabrication. En cas de défaut, nous assurons un remplacement gratuit ou un remboursement.',
    },
  },
  'faq-5': {
    en: {
      question: 'What fabrics are used in Miniba Baby sleep sets?',
      answer:
        'Miniba Masal sleep sets, muslin blankets, waffle pikes, and crib sheets are handmade using breathable 100% natural cotton fabrics suited to delicate baby skin.',
    },
    fr: {
      question: 'Quels tissus sont utilisés pour les parures Miniba Bébé ?',
      answer:
        'Nos parures Miniba Masal, couvertures en mousseline, piqués gaufrés et draps sont confectionnés à la main en pur coton 100 % respirant adapté aux peaux délicates.',
    },
  },
};

export function localizeCategory(category: string, lang: Language): string {
  if (lang === 'tr') return category;
  const entry = CATEGORY_MAP[category];
  if (!entry) return category;
  return lang === 'fr' ? entry.fr : entry.en;
}

export function localizeProductName(product: Product, lang: Language): string {
  if (lang === 'tr') return product.name;
  if (lang === 'fr' && product.nameFr) return product.nameFr;
  if (lang === 'en' && product.nameEn) return product.nameEn;
  if (product.readyTemplateId && TEMPLATE_MAP[product.readyTemplateId]) {
    return lang === 'fr'
      ? TEMPLATE_MAP[product.readyTemplateId].fr.name
      : TEMPLATE_MAP[product.readyTemplateId].en.name;
  }
  const babyFallback: Record<string, { en: string; fr: string }> = {
    'prod-masal-muslin-set': {
      en: 'Miniba Masal Muslin Blanket & Plain Sheet Set',
      fr: 'Parure Miniba Masal Mousseline & Drap Uni',
    },
    'prod-masal-krem-pike-set': {
      en: 'Miniba Masal Cream Pike & Printed Sheet Sleep Set',
      fr: 'Parure Miniba Masal Piqué Crème & Drap Imprimé',
    },
    'prod-masal-uyku-seti': {
      en: 'Miniba Masal Complete Sleep Set',
      fr: 'Parure de Lit Complète Miniba Masal',
    },
    'prod-dogal-muslin-battaniye': {
      en: 'Miniba Natural Cotton Muslin Blanket',
      fr: 'Couverture Mousseline Pur Coton Miniba',
    },
    'prod-desenli-bebek-carsafi': {
      en: 'Miniba Printed Baby Crib Sheet',
      fr: 'Drap Bébé Imprimé Miniba',
    },
    'prod-sade-bebek-carsafi': {
      en: 'Miniba Plain Baby Crib Sheet',
      fr: 'Drap Bébé Uni Miniba',
    },
  };
  const fallback = babyFallback[product.id];
  if (fallback) return lang === 'fr' ? fallback.fr : fallback.en;
  return product.name;
}

export function localizeProductDescription(product: Product, lang: Language): string {
  if (lang === 'tr') return product.description;
  if (lang === 'fr' && product.descriptionFr) return product.descriptionFr;
  if (lang === 'en' && product.descriptionEn) return product.descriptionEn;
  if (product.readyTemplateId && TEMPLATE_MAP[product.readyTemplateId]) {
    const base =
      lang === 'fr'
        ? TEMPLATE_MAP[product.readyTemplateId].fr.description
        : TEMPLATE_MAP[product.readyTemplateId].en.description;
    return lang === 'fr'
      ? `${base} Commandez tel quel ou personnalisez le vêtement (T-shirt, Sweat, Hoodie), la couleur et le pressage ou la broderie dans notre Studio.`
      : `${base} Order as-is or customize garment style (T-shirt, Sweatshirt, Hoodie), color, sleeves, and pressing or sewing in our Design Studio.`;
  }
  if (product.category === 'baby') {
    return lang === 'fr'
      ? 'Textile bébé fait main en pur coton 100 % respirant, confectionné avec soin par Miniba Atelier pour les peaux sensibles.'
      : 'Handmade breathable 100% cotton baby textile crafted by Miniba Atelier for delicate skin.';
  }
  return product.description;
}

export function localizeTemplate(
  tpl: { id: string; name: string; description: string; category: string },
  lang: Language
) {
  if (lang === 'tr') return { name: tpl.name, description: tpl.description, category: tpl.category };
  const mapped = TEMPLATE_MAP[tpl.id];
  const entry = mapped ? (lang === 'fr' ? mapped.fr : mapped.en) : undefined;
  return {
    name: entry?.name || tpl.name,
    description: entry?.description || tpl.description,
    category: localizeCategory(tpl.category, lang),
  };
}

export function localizeFaq(faq: FaqItem, lang: Language): { question: string; answer: string } {
  if (lang === 'tr') return { question: faq.question, answer: faq.answer };
  const mapped = FAQ_MAP[faq.id];
  if (!mapped) return { question: faq.question, answer: faq.answer };
  return lang === 'fr' ? mapped.fr : mapped.en;
}

export function formatPrice(
  amountTry: number,
  currency: Currency = 'TRY',
  lang: Language = 'tr',
  rates: Partial<Record<Currency, number>> = DEFAULT_EXCHANGE_RATES
): string {
  const converted = convertFromTRY(amountTry, currency, rates);
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'tr-TR';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

export function formatTRY(amount: number, lang: Language = 'tr'): string {
  return formatPrice(amount, 'TRY', lang);
}
