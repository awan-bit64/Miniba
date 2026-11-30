import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Heart,
  MessageCircle,
  Star,
} from 'lucide-react';
import type {
  Currency,
  CustomerReview,
  DesignTemplate,
  GarmentType,
  Language,
  PricingConfig,
  Product,
  SiteContent,
  TShirtColor,
} from '../types';
import { ASSETS, GARMENT_COLOR_HEX } from '../constants/assets';
import {
  formatPrice,
  localizeCategory,
  localizeColorLabel,
  localizeProductDescription,
  localizeProductName,
  localizeTemplate,
  TRANSLATIONS,
  trEnFr,
} from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { TShirtLiveMockup } from './TShirtLiveMockup';
import type { AppRoute } from './Navbar';

interface HomePageProps {
  products: Product[];
  templates: DesignTemplate[];
  reviews: CustomerReview[];
  siteContent: SiteContent;
  pricing: PricingConfig;
  lang: Language;
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
  onOpenProduct: (slug: string) => void;
  onCustomizeTemplate: (template: DesignTemplate) => void;
  onQuickAddProduct: (product: Product) => void;
  onReviewSubmitted: () => void;
}

const SWATCH_COLORS: Array<{ id: Exclude<TShirtColor, 'custom'>; hex: string }> = [
  { id: 'sea-blue', hex: GARMENT_COLOR_HEX['sea-blue'] },
  { id: 'red', hex: GARMENT_COLOR_HEX.red },
  { id: 'black', hex: GARMENT_COLOR_HEX.black },
  { id: 'white', hex: GARMENT_COLOR_HEX.white },
];

export function HomePage({
  products,
  templates,
  reviews,
  siteContent,
  pricing,
  lang,
  currency,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
  onOpenProduct,
  onCustomizeTemplate,
  onQuickAddProduct,
  onReviewSubmitted,
}: HomePageProps) {
  const t = (key: string) => TRANSLATIONS[lang][key] || key;
  const babyProducts = products.filter((p) => p.category === 'baby').slice(0, 3);
  const popularTemplates = templates.filter((tpl) => tpl.enabled).slice(0, 4);

  const [showcaseGarment, setShowcaseGarment] = useState<GarmentType>('tshirt');
  const [showcaseColor, setShowcaseColor] = useState<TShirtColor>('sea-blue');
  const [showcaseName, setShowcaseName] = useState('MİNİBA');
  const [collectionTab, setCollectionTab] = useState<'baby' | 'apparel'>('baby');

  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewOrderCode, setReviewOrderCode] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewError(null);
    setReviewNotice(null);
    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: reviewAuthor,
          orderCode: reviewOrderCode,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(
          data.error ||
            trEnFr(
              lang,
              'Değerlendirme gönderilemedi.',
              'Could not submit review.',
              'Impossible d’envoyer votre avis.'
            )
        );
      } else {
        setReviewNotice(
          trEnFr(
            lang,
            data.message,
            'Thank you! Your review has been received and will appear once approved.',
            'Merci ! Votre avis a bien été reçu et apparaîtra après validation.'
          )
        );
        setReviewAuthor('');
        setReviewOrderCode('');
        setReviewComment('');
        onReviewSubmitted();
      }
    } catch {
      setReviewError(
        trEnFr(
          lang,
          'Bağlantı hatası oluştu.',
          'Network connection error.',
          'Erreur de connexion réseau.'
        )
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  const heroSubheadline =
    lang === 'tr'
      ? siteContent.heroSubheadline
      : lang === 'en'
        ? 'Handmade 100% cotton baby sleep sets and personalized T-shirts, sweatshirts, and hoodies shaped by pressing or fine embroidery.'
        : 'Parures bébé 100 % coton faites main et t-shirts, sweatshirts et hoodies personnalisés par pressage ou broderie fine.';

  const aboutStoryCopy =
    lang === 'tr'
      ? siteContent.aboutStory
      : lang === 'en'
        ? 'Born from a mother’s care, Miniba Atelier brings natural cotton warmth to baby bedding and quiet tailoring to personalized everyday garments — finished by crisp heat pressing or tactile atelier embroidery.'
        : 'Né de l’attention d’une maman, Miniba Atelier réunit la douceur du coton naturel pour bébé et le savoir-faire sur mesure pour vos vêtements personnalisés en pressage ou broderie.';

  const showcaseInk = showcaseColor === 'white' ? '#263214' : '#FAFBF6';
  const showcaseSubInk = showcaseColor === 'white' ? '#587223' : '#C9D29F';

  return (
    <div className="bg-atelier-linen">
      {/* 1. EDITORIAL ARCHED HERO */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-7">
            {/* Quiet Editorial Lead */}
            <div className="flex items-center gap-3 text-xs text-[#587223] font-medium">
              <svg viewBox="0 0 36 16" className="w-7 h-3.5 text-[#587223] shrink-0" aria-hidden="true">
                <path
                  d="M2 12 C11 10 22 6 34 3 M12 10 C11 5 16 3 20 5 C17 8 15 10 12 10 Z M22 7 C22 2 27 1 30 3 C28 6 25 7 22 7 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                {trEnFr(
                  lang,
                  'El Yapımı Doğal Bebek Tekstili · Kişiye Özel Giyim Atölyesi',
                  'Handmade Natural Baby Textiles · Custom Apparel Atelier',
                  'Textiles Bébé Faits Main · Atelier de Création Sur Mesure'
                )}
              </span>
            </div>

            <h1
              className="font-editorial text-[46px] sm:text-[58px] lg:text-[66px] leading-[1.03] font-medium text-[#222B14] tracking-[-0.015em]"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'tr' ? (
                <>
                  Her Detayında <em className="italic font-normal text-[#587223]">Sana Özel</em> Bir Dokunuş.
                </>
              ) : lang === 'fr' ? (
                <>
                  Une Touche <em className="italic font-normal text-[#587223]">Personnelle</em> dans Chaque Détail.
                </>
              ) : (
                <>
                  A Personal Touch, <em className="italic font-normal text-[#587223]">Crafted</em> in Every Detail.
                </>
              )}
            </h1>

            <p className="text-base sm:text-[17px] text-[#4A5438] leading-relaxed max-w-lg">
              {heroSubheadline}
            </p>

            {/* Sculpted Organic Capsule CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('designer')}
                className="group inline-flex items-center gap-3 pl-6 pr-2.5 py-2.5 rounded-full bg-[#263214] text-[#FAFBF6] text-sm font-medium hover:bg-[#587223] transition-colors shadow-sm whitespace-nowrap"
              >
                <span>{t('cta.designOwn')}</span>
                <span className="w-8 h-8 rounded-full bg-[#C9D29F] text-[#222B14] inline-flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('baby')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#B8C49E] bg-white/70 text-[#263214] text-sm font-medium hover:bg-white hover:border-[#587223] transition-colors whitespace-nowrap"
              >
                <span>{t('cta.babyCollection')}</span>
              </button>
            </div>

            {/* Quiet Unboxed Craft Signature */}
            <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5E684B]">
              <span>{trEnFr(lang, 'Tişört · Sweatshirt · Hoodie', 'T-Shirt · Sweatshirt · Hoodie', 'T-Shirt · Sweat · Hoodie')}</span>
              <span aria-hidden="true">·</span>
              <span>{trEnFr(lang, 'Pres Baskı & Dikiş / Nakış', 'Pressing & Sewing', 'Pressage & Broderie')}</span>
              <span aria-hidden="true">·</span>
              <span>{trEnFr(lang, 'Ön, Arka & Kol Tasarımı', 'Front, Back & Sleeves', 'Devant, Dos & Manches')}</span>
            </div>
          </div>

          {/* Right: Tall Architectural Arch Window + Floating Organic Circular Seal */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[520px]">
              {/* Soft sage botanical shadow aura */}
              <div
                aria-hidden="true"
                className="absolute -inset-4 shape-arch bg-[#E4EAD4]/65 -rotate-2 scale-[0.99]"
              />
              <div className="relative aspect-[4/4.6] shape-arch overflow-hidden shadow-xl border border-[#DCE3CA] bg-[#EDEFE4]">
                <SafeImage
                  src={ASSETS.heroAtelier}
                  alt={trEnFr(
                    lang,
                    'Miniba Atelier doğal müslin bebek battaniyesi ve pamuklu giyim seçkisi',
                    'Miniba Atelier organic muslin baby blanket beside heavyweight cotton apparel',
                    'Couverture mousseline Miniba Atelier et vêtements en coton naturel'
                  )}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Overlapping Circular Atelier Medallion Seal */}
              <button
                type="button"
                onClick={() => onNavigate('designer')}
                className="hidden sm:flex absolute -left-7 bottom-10 w-32 h-32 rounded-full bg-[#FAFBF6]/96 backdrop-blur-sm border border-[#C9D29F] shadow-lg flex-col items-center justify-center text-center p-3 hover:scale-105 transition-transform"
              >
                <span className="font-editorial italic text-xl leading-none text-[#587223]">
                  100%
                </span>
                <span className="text-[11px] font-semibold text-[#263214] mt-1 leading-tight">
                  {trEnFr(lang, 'Doğal Pamuk', 'Natural Cotton', 'Coton Naturel')}
                </span>
                <span className="text-[10px] text-[#5E684B] mt-0.5">
                  {trEnFr(lang, 'Atölyeyi Aç', 'Open Studio', 'Ouvrir Studio')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STAGGERED ORGANIC DIPTYCH — TWO SIGNATURE WORLDS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <h2 className="font-editorial text-4xl sm:text-5xl text-[#222B14] leading-[1.08] max-w-lg">
            {lang === 'tr' ? (
              <>
                İki Dünya, <em className="italic font-normal text-[#587223]">Tek Atölye</em>
              </>
            ) : lang === 'fr' ? (
              <>
                Deux Univers, <em className="italic font-normal text-[#587223]">Un Atelier</em>
              </>
            ) : (
              <>
                Two Quiet Worlds, <em className="italic font-normal text-[#587223]">One Atelier</em>
              </>
            )}
          </h2>
          <p className="text-sm text-[#4A5438] max-w-md leading-relaxed">
            {trEnFr(
              lang,
              'Nefes alan pamuklu bebek uyku setlerinden, baskı veya nakışla sizin şekillendirdiğiniz tişört, sweatshirt ve hoodielere.',
              'From breathable organic cotton baby sleep sets to personalized T-shirts, sweatshirts, and hoodies shaped by your hand.',
              'Des parures de lit bébé en coton respirant aux t-shirts, sweatshirts et hoodies façonnés selon vos envies.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Arched Miniba Baby Gallery Frame */}
          <div className="md:col-span-6 group">
            <button
              type="button"
              onClick={() => onNavigate('baby')}
              className="block w-full text-left"
            >
              <div className="aspect-[4/4.2] shape-arch-soft overflow-hidden bg-[#ECEFE3] border border-[#DCE3CA] shadow-sm">
                <SafeImage
                  src={ASSETS.babyMasalPike}
                  alt={trEnFr(
                    lang,
                    'Miniba Bebek doğal pamuklu uyku setleri',
                    'Miniba Baby natural cotton sleep sets',
                    'Parures de sommeil bébé Miniba en coton naturel'
                  )}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </button>
            <div className="pt-6 px-2 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#5E684B] mb-1">
                  {trEnFr(lang, 'Doğal · El Yapımı · %100 Pamuk', 'Natural · Handmade · 100% Cotton', 'Naturel · Fait Main · 100 % Coton')}
                </p>
                <h3 className="font-editorial text-3xl text-[#222B14] mb-2">
                  {trEnFr(lang, 'Miniba Bebek', 'Miniba Baby', 'Miniba Bébé')}
                </h3>
                <p className="text-sm text-[#4A5438] leading-relaxed max-w-md">
                  {trEnFr(
                    lang,
                    'Miniba Masal uyku setleri, dört kat müslin battaniyeler ve hassas bebek cildine uygun krem pikeler.',
                    'Miniba Masal sleep sets, breathable muslin blankets, cream waffle pikes, and gentle crib sheets.',
                    'Parures Miniba Masal, couvertures en mousseline respirante, piqués crème et draps en coton doux.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('baby')}
                aria-label={trEnFr(lang, 'Miniba Bebek’i Keşfet', 'Explore Miniba Baby', 'Découvrir Miniba Bébé')}
                className="w-12 h-12 rounded-full border border-[#B8C49E] bg-white inline-flex items-center justify-center text-[#263214] group-hover:bg-[#587223] group-hover:text-white group-hover:border-[#587223] transition-colors shrink-0 mt-2"
              >
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Right (Staggered): Leaf-Sculpted Custom Apparel Frame */}
          <div className="md:col-span-6 md:mt-16 group">
            <button
              type="button"
              onClick={() => onNavigate('designer')}
              className="block w-full text-left"
            >
              <div className="aspect-[4/4.2] shape-leaf-lg overflow-hidden bg-[#ECEFE3] border border-[#DCE3CA] shadow-sm">
                <SafeImage
                  src={ASSETS.readyTshirtEditorial}
                  alt={trEnFr(
                    lang,
                    'Kişiye özel tişört, sweatshirt ve hoodie koleksiyonu',
                    'Custom T-shirt, sweatshirt, and hoodie collection',
                    'Collection de t-shirts, sweatshirts et hoodies personnalisés'
                  )}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </button>
            <div className="pt-6 px-2 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#5E684B] mb-1">
                  {trEnFr(lang, 'Tişört · Sweatshirt · Hoodie · Baskı & Nakış', 'T-Shirts · Sweatshirts · Hoodies · Press & Sew', 'T-Shirts · Sweats · Hoodies · Pressage & Broderie')}
                </p>
                <h3 className="font-editorial text-3xl text-[#222B14] mb-2">
                  {trEnFr(lang, 'Kişiye Özel Tasarım Giyim', 'Custom Apparel Studio', 'Atelier Sur Mesure')}
                </h3>
                <p className="text-sm text-[#4A5438] leading-relaxed max-w-md">
                  {trEnFr(
                    lang,
                    'Beyaz, Siyah, Deniz Mavisi, Kırmızı veya tamamen kendi özel rengini seç; ön, arka ve kolları kolayca tasarla.',
                    'Pick White, Black, Sea Blue, Red, or your own custom color — then style front, back, and sleeves effortlessly.',
                    'Choisissez Blanc, Noir, Bleu Mer, Rouge ou votre teinte sur mesure — créez sur devant, dos et manches.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('designer')}
                aria-label={trEnFr(lang, 'Tasarım Stüdyosunu Aç', 'Open Design Studio', 'Ouvrir le Studio')}
                className="w-12 h-12 rounded-full bg-[#587223] text-[#FAFBF6] inline-flex items-center justify-center group-hover:bg-[#263214] transition-colors shrink-0 mt-2"
              >
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE ATELIER FITTING TABLE (DEEP FOREST WITH SOFT CURVED CORNERS) */}
      <section className="max-w-[1380px] mx-auto px-3 sm:px-6">
        <div className="bg-[#1E2712] text-[#FAFBF6] rounded-[40px] sm:rounded-[64px] px-6 sm:px-12 lg:px-16 py-16 lg:py-20 shadow-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-7">
              <div className="space-y-3">
                <p className="text-xs text-[#C9D29F] font-medium">
                  {trEnFr(lang, 'Canlı Atölye Önizlemesi', 'Live Fitting Table', 'Aperçu en Direct')}
                </p>
                <h2
                  className="font-editorial text-4xl sm:text-5xl leading-[1.06] text-[#FAFBF6]"
                  style={{ textWrap: 'balance' }}
                >
                  {lang === 'tr' ? (
                    <>
                      Kendi Parçanı <em className="italic font-normal text-[#C9D29F]">Saniyeler İçinde</em> Tasarla.
                    </>
                  ) : lang === 'fr' ? (
                    <>
                      Façonnez Votre Pièce <em className="italic font-normal text-[#C9D29F]">en Quelques Clics</em>.
                    </>
                  ) : (
                    <>
                      Try Your Piece <em className="italic font-normal text-[#C9D29F]">Live</em> Before You Create.
                    </>
                  )}
                </h2>
                <p className="text-sm sm:text-base text-[#CBD4B5] leading-relaxed">
                  {trEnFr(
                    lang,
                    'Gerçek pamuklu ürün fotoğrafları üzerinde renk, model ve yazını anında dene; ardından tam stüdyoda ön, arka ve kolları tamamla.',
                    'Preview colors, garments, and lettering live on real studio photography — then open the guided studio to style front, back, and sleeves.',
                    'Testez couleurs, modèles et texte en direct sur nos vraies photos studio avant d’ouvrir le studio complet.'
                  )}
                </p>
              </div>

              {/* Tactile Non-Rectangular Quick Controls */}
              <div className="space-y-5 pt-2">
                {/* Capsule Garment Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#2B371A] border border-[#3E4E27]">
                  {(['tshirt', 'sweatshirt', 'hoodie'] as GarmentType[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setShowcaseGarment(g)}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                        showcaseGarment === g
                          ? 'bg-[#C9D29F] text-[#1E2712] font-semibold shadow-xs'
                          : 'text-[#CBD4B5] hover:text-white'
                      }`}
                    >
                      {g === 'tshirt'
                        ? trEnFr(lang, 'Tişört', 'Tee', 'T-Shirt')
                        : g === 'sweatshirt'
                          ? 'Sweatshirt'
                          : 'Hoodie'}
                    </button>
                  ))}
                </div>

                {/* Circular Cotton Color Discs */}
                <div className="flex items-center gap-3.5 flex-wrap">
                  {SWATCH_COLORS.map((c) => {
                    const active = showcaseColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setShowcaseColor(c.id)}
                        aria-label={localizeColorLabel(c.id, lang)}
                        title={localizeColorLabel(c.id, lang)}
                        className={`relative w-10 h-10 rounded-full transition-transform flex items-center justify-center ${
                          active
                            ? 'scale-110 ring-2 ring-[#C9D29F] ring-offset-2 ring-offset-[#1E2712]'
                            : 'hover:scale-105 opacity-90 hover:opacity-100 ring-1 ring-white/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {active && (
                          <Check
                            className={`w-4 h-4 ${
                              c.id === 'white' ? 'text-[#222B14]' : 'text-white'
                            }`}
                            strokeWidth={2.5}
                          />
                        )}
                      </button>
                    );
                  })}
                  <span className="text-xs text-[#C9D29F] ml-1">
                    {localizeColorLabel(showcaseColor, lang)}
                  </span>
                </div>

                {/* Pill Text Preview Input */}
                <div className="max-w-sm">
                  <label htmlFor="hero-preview-name" className="sr-only">
                    {trEnFr(lang, 'Önizleme metni', 'Live preview text on garment', 'Texte d’aperçu')}
                  </label>
                  <input
                    id="hero-preview-name"
                    type="text"
                    maxLength={18}
                    value={showcaseName}
                    onChange={(e) => setShowcaseName(e.target.value)}
                    placeholder={trEnFr(
                      lang,
                      'İsmini veya kısa bir söz yaz...',
                      'Type a name or short word...',
                      'Écrivez un prénom ou un mot...'
                    )}
                    className="w-full px-5 py-3 rounded-full bg-[#2B371A] border border-[#45562C] text-sm text-[#FAFBF6] placeholder:text-[#8E9A74] focus:outline-none focus:border-[#C9D29F]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('designer')}
                  className="group inline-flex items-center gap-3 pl-6 pr-2.5 py-2.5 rounded-full bg-[#C9D29F] text-[#1E2712] text-sm font-semibold hover:bg-[#DCE3B8] transition-colors"
                >
                  <span>{t('cta.startDesign')}</span>
                  <span className="w-8 h-8 rounded-full bg-[#1E2712] text-[#FAFBF6] inline-flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              </div>
            </div>

            {/* Right: Real Dyed Studio Mockups inside Sculpted Organic Frames */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-4 sm:gap-7 items-center">
              <div className="shape-arch-soft overflow-hidden bg-[#F2EFE6] shadow-2xl border-2 border-[#394823]">
                <TShirtLiveMockup
                  garmentType={showcaseGarment}
                  color={showcaseColor}
                  side="front"
                  elements={[
                    {
                      id: 'home-demo-1',
                      type: 'text',
                      x: 50,
                      y: 38,
                      width: 80,
                      height: 18,
                      rotation: 0,
                      zIndex: 1,
                      text: showcaseName || 'MİNİBA',
                      fontFamily: '"Cormorant Garamond", serif',
                      fontSize: 96,
                      fontWeight: 'bold',
                      color: showcaseInk,
                      letterSpacing: 8,
                    },
                    {
                      id: 'home-demo-2',
                      type: 'text',
                      x: 50,
                      y: 52,
                      width: 66,
                      height: 9,
                      rotation: 0,
                      zIndex: 2,
                      text: 'ATELIER EDITION',
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                      fontSize: 28,
                      fontWeight: 'normal',
                      color: showcaseSubInk,
                      letterSpacing: 10,
                    },
                  ]}
                />
              </div>
              <div className="shape-leaf-lg overflow-hidden bg-[#F2EFE6] shadow-2xl border-2 border-[#394823] mt-10 sm:mt-14">
                <TShirtLiveMockup
                  garmentType={showcaseGarment === 'hoodie' ? 'sweatshirt' : 'hoodie'}
                  color={showcaseColor === 'white' ? 'black' : 'white'}
                  side="front"
                  elements={templates[2]?.frontElements || []}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CURATED ATELIER PIECES (CLEAN INTERACTIVE TABBED SHOWCASE) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#222B14] leading-tight">
              {trEnFr(lang, 'Atölyeden Seçkiler', 'Curated From the Atelier', 'Sélection de l’Atelier')}
            </h2>
          </div>

          {/* Sculpted Capsule Collection Switcher */}
          <div className="inline-flex items-center p-1.5 rounded-full bg-[#ECEFE3] border border-[#DCE3CA] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setCollectionTab('baby')}
              className={`px-5 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                collectionTab === 'baby'
                  ? 'bg-[#263214] text-[#FAFBF6] shadow-xs'
                  : 'text-[#4A5438] hover:text-[#222B14]'
              }`}
            >
              {trEnFr(lang, 'Miniba Bebek Setleri', 'Miniba Baby Sets', 'Parures Miniba Bébé')}
            </button>
            <button
              type="button"
              onClick={() => setCollectionTab('apparel')}
              className={`px-5 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                collectionTab === 'apparel'
                  ? 'bg-[#263214] text-[#FAFBF6] shadow-xs'
                  : 'text-[#4A5438] hover:text-[#222B14]'
              }`}
            >
              {trEnFr(lang, 'Hazır Tasarımlar', 'Ready Designs', 'Modèles Prêts')}
            </button>
          </div>
        </div>

        {collectionTab === 'baby' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {babyProducts.map((product) => {
              const wished = wishlistIds.includes(product.id);
              const prodName = localizeProductName(product, lang);
              const prodDesc = localizeProductDescription(product, lang);
              return (
                <article
                  key={product.id}
                  className="group flex flex-col shape-leaf bg-white border border-[#E2E8D4] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3.4] overflow-hidden bg-[#F2F4EB]">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product.slug)}
                      className="block w-full h-full text-left"
                      aria-label={trEnFr(lang, `${prodName} detaylarını gör`, `View ${prodName}`, `Voir ${prodName}`)}
                    >
                      <SafeImage
                        src={product.images[0]}
                        alt={prodName}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={
                        wished
                          ? trEnFr(lang, `${prodName} favorilerden çıkar`, `Remove ${prodName} from wishlist`, `Retirer ${prodName} des favoris`)
                          : trEnFr(lang, `${prodName} favorilere ekle`, `Add ${prodName} to wishlist`, `Ajouter ${prodName} aux favoris`)
                      }
                      className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/92 backdrop-blur-xs text-[#263214] hover:bg-white inline-flex items-center justify-center shadow-xs transition-colors"
                    >
                      <Heart
                        className={`w-4 h-4 ${wished ? 'fill-[#587223] text-[#587223]' : ''}`}
                        strokeWidth={1.7}
                      />
                    </button>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#5E684B] mb-1.5">
                        {localizeCategory(product.subcategory, lang)} ·{' '}
                        {trEnFr(lang, '%100 Pamuk', '100% Cotton', '100 % Coton')}
                      </p>
                      <h3 className="text-base font-semibold text-[#263214] leading-snug mb-2 font-sans">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product.slug)}
                          className="text-left hover:text-[#587223] transition-colors"
                        >
                          {prodName}
                        </button>
                      </h3>
                      <p className="text-xs text-[#4A5438] line-clamp-2 leading-relaxed mb-5">
                        {prodDesc}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#EDF1E4] flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-[15px] font-semibold text-[#263214]">
                          {formatPrice(product.price, currency, lang, pricing.exchangeRates)}
                        </span>
                        {product.compareAtPrice && (
                          <span className="text-xs text-[#7D8768] line-through">
                            {formatPrice(product.compareAtPrice, currency, lang, pricing.exchangeRates)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAddProduct(product)}
                        className="px-4 py-2 rounded-full text-xs font-medium bg-[#587223] text-[#FAFBF6] hover:bg-[#435818] transition-colors whitespace-nowrap"
                      >
                        {t('cta.addToCart')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularTemplates.map((tpl) => {
              const loc = localizeTemplate(tpl, lang);
              return (
                <article
                  key={tpl.id}
                  className="group shape-leaf border border-[#E2E8D4] bg-white flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="overflow-hidden">
                    <TShirtLiveMockup
                      garmentType={tpl.defaultGarment || 'tshirt'}
                      color={tpl.defaultColor}
                      side="front"
                      elements={tpl.frontElements}
                      alt={loc.name}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-[#5E684B] mb-1">
                        {loc.category} · {localizeColorLabel(tpl.defaultColor, lang)}
                      </p>
                      <h3 className="text-sm font-semibold text-[#263214] mb-1.5 font-sans">
                        {loc.name}
                      </h3>
                      <p className="text-xs text-[#4A5438] line-clamp-2 mb-4">
                        {loc.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#EDF1E4] flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#263214] tabular-nums">
                        {formatPrice(tpl.price, currency, lang, pricing.exchangeRates)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCustomizeTemplate(tpl)}
                        className="px-4 py-1.5 rounded-full text-xs font-medium border border-[#587223] text-[#587223] hover:bg-[#587223] hover:text-[#FAFBF6] transition-colors whitespace-nowrap"
                      >
                        {trEnFr(lang, 'Özelleştir', 'Customize', 'Personnaliser')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate(collectionTab === 'baby' ? 'baby' : 'ready-designs')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#B8C49E] bg-white text-xs font-semibold text-[#263214] hover:border-[#587223] hover:text-[#587223] transition-colors"
          >
            <span>
              {collectionTab === 'baby'
                ? trEnFr(lang, 'Tüm Bebek Koleksiyonunu Gör', 'Explore Full Baby Collection', 'Voir toute la collection bébé')
                : trEnFr(lang, 'Tüm Hazır Tasarımları Gör', 'Explore All Ready Designs', 'Voir tous les modèles prêts')}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 5. ATELIER STORY & AUTHENTIC VOICES (SERENE EDITORIAL SPLIT) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left: Arched Craftsmanship Portrait + Concise Story */}
          <div className="lg:col-span-6 space-y-6">
            <div className="aspect-[4/3.2] shape-arch-soft overflow-hidden border border-[#DCE3CA] bg-[#EDEFE4] shadow-sm">
              <SafeImage
                src={ASSETS.atelierStory}
                alt={trEnFr(
                  lang,
                  'Miniba Atelier el emeği kumaş kesim ve tasarım süreci',
                  'Miniba Atelier handmade textile cutting and design studio',
                  'Atelier de couture et de création textile Miniba Atelier'
                )}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-1 space-y-3">
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#222B14]">
                {t('section.whyMiniba')}
              </h2>
              <p className="text-sm sm:text-base text-[#4A5438] leading-relaxed">
                {aboutStoryCopy}
              </p>
            </div>
          </div>

          {/* Right: Organic Leaf Card for Authentic Customer Reviews & Direct Atelier Care */}
          <div className="lg:col-span-6 shape-leaf-lg bg-white border border-[#E2E8D4] p-7 sm:p-10 space-y-6 shadow-xs">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-xs text-[#587223] font-medium mb-1">
                  {trEnFr(lang, 'Gerçek Müşteri Deneyimleri', 'Verified Customer Voices', 'Avis Vérifiés')}
                </p>
                <h3 className="font-editorial text-3xl text-[#222B14]">
                  {t('section.reviews')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewFormOpen((v) => !v)}
                className="px-4 py-2 rounded-full text-xs font-medium border border-[#587223] text-[#587223] hover:bg-[#587223] hover:text-[#FAFBF6] transition-colors"
              >
                {reviewFormOpen
                  ? trEnFr(lang, 'Formu Kapat', 'Close', 'Fermer')
                  : trEnFr(lang, 'Değerlendirme Bırak', 'Write a Review', 'Laisser un avis')}
              </button>
            </div>

            {reviewFormOpen && (
              <form
                onSubmit={handleSubmitReview}
                className="p-5 rounded-3xl bg-[#F6F7F0] border border-[#DCE3CA] space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rev-name" className="block text-xs text-[#4A5438] mb-1">
                      {trEnFr(lang, 'Adınız Soyadınız *', 'Full Name *', 'Nom complet *')}
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      required
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      className="w-full px-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223]"
                    />
                  </div>
                  <div>
                    <label htmlFor="rev-order" className="block text-xs text-[#4A5438] mb-1">
                      {trEnFr(lang, 'Sipariş Kodu', 'Order Code', 'N° de commande')}
                    </label>
                    <input
                      id="rev-order"
                      type="text"
                      value={reviewOrderCode}
                      onChange={(e) => setReviewOrderCode(e.target.value)}
                      placeholder="MNB-..."
                      className="w-full px-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= reviewRating
                            ? 'fill-[#587223] text-[#587223]'
                            : 'text-[#C6CFAF]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div>
                  <label htmlFor="rev-comment" className="block text-xs text-[#4A5438] mb-1">
                    {trEnFr(lang, 'Yorumunuz *', 'Your Review *', 'Votre avis *')}
                  </label>
                  <textarea
                    id="rev-comment"
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-white border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223]"
                  />
                </div>
                {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}
                {reviewNotice && <p className="text-xs text-[#435818] font-medium">{reviewNotice}</p>}
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] disabled:opacity-50"
                >
                  {reviewSubmitting
                    ? trEnFr(lang, 'Gönderiliyor...', 'Submitting...', 'Envoi...')
                    : trEnFr(lang, 'Değerlendirmeyi Gönder', 'Submit Review', 'Publier l’avis')}
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <div className="p-6 rounded-3xl bg-[#F6F7F0] space-y-4">
                <p className="font-editorial text-2xl text-[#222B14]">
                  {trEnFr(
                    lang,
                    'Gerçek müşteri değerlendirmeleri burada paylaşılır.',
                    'Authentic customer reviews are published here.',
                    'Les vrais avis de nos clients s’affichent ici.'
                  )}
                </p>
                <p className="text-xs text-[#5E684B] leading-relaxed">
                  {trEnFr(
                    lang,
                    'Miniba Atelier’de sahte yorumlara yer verilmez; yalnızca gerçek müşterilerimizin gönderdiği ve onaylanan deneyimler yayınlanır.',
                    'At Miniba Atelier we never fabricate testimonials — only verified experiences submitted by real customers appear here once approved.',
                    'Chez Miniba Atelier, aucun faux témoignage — seuls les avis authentiques validés sont publiés.'
                  )}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <a
                    href={`https://wa.me/${siteContent.whatsappPhone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#263214] text-[#FAFBF6] text-xs font-medium hover:bg-[#587223] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{trEnFr(lang, 'WhatsApp’tan Sor', 'Message on WhatsApp', 'Écrire sur WhatsApp')}</span>
                  </a>
                  <span className="text-xs text-[#5E684B] tabular-nums">
                    {siteContent.displayPhone}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.slice(0, 3).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-3xl bg-[#F6F7F0] border border-[#E4EAD4] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#222B14]">{rev.authorName}</span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'fill-[#587223] text-[#587223]' : 'text-[#C6CFAF]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#4A5438] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
