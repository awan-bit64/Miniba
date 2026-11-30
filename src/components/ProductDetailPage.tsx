import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import type {
  CraftMethod,
  Currency,
  DesignTemplate,
  GarmentType,
  Language,
  PricingConfig,
  Product,
  TShirtColor,
} from '../types';
import { resolveGarmentHex } from '../constants/assets';
import {
  formatPrice,
  localizeCategory,
  localizeColorLabel,
  localizeCraftMethod,
  localizeGarmentType,
  localizeProductDescription,
  localizeProductName,
  trEnFr,
} from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { TShirtLiveMockup } from './TShirtLiveMockup';

interface ProductDetailPageProps {
  product: Product;
  template?: DesignTemplate;
  pricing: PricingConfig;
  lang: Language;
  currency: Currency;
  isWished: boolean;
  onToggleWishlist: (productId: string) => void;
  onBack: () => void;
  onAddToCart: (opts: {
    product: Product;
    size: string;
    color?: TShirtColor;
    garmentType?: GarmentType;
    craftMethod?: CraftMethod;
    unitPriceOverride?: number;
    quantity: number;
  }) => void;
  onCustomizeTemplate?: (template: DesignTemplate, color: TShirtColor) => void;
}

export function ProductDetailPage({
  product,
  template,
  pricing,
  lang,
  currency,
  isWished,
  onToggleWishlist,
  onBack,
  onAddToCart,
  onCustomizeTemplate,
}: ProductDetailPageProps) {
  const isApparel = product.category === 'ready-tshirt';
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standart');
  const [selectedColor, setSelectedColor] = useState<TShirtColor>(
    template?.defaultColor || product.colors?.[0] || 'white'
  );
  const [selectedGarment, setSelectedGarment] = useState<GarmentType>(
    template?.defaultGarment || product.garmentTypes?.[0] || 'tshirt'
  );
  const [selectedCraft, setSelectedCraft] = useState<CraftMethod>('pressing');
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const productName = localizeProductName(product, lang);
  const productDescription = localizeProductDescription(product, lang);
  const productSubcategory = localizeCategory(product.subcategory, lang);

  const garmentSurcharge = isApparel
    ? pricing.garmentSurcharges?.[selectedGarment] || 0
    : 0;
  const craftSurcharge = isApparel
    ? selectedCraft === 'sewing'
      ? Math.max(0, (pricing.sewingFee || 0) - (pricing.pressingFee || 0))
      : 0
    : 0;
  const effectiveUnitPrice = product.price + garmentSurcharge + craftSurcharge;

  // Inject Schema.org Product JSON-LD for SEO
  useEffect(() => {
    const scriptId = 'miniba-product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: productName,
      description: productDescription,
      category: productSubcategory,
      brand: { '@type': 'Brand', name: 'Miniba Atelier' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'TRY',
        price: effectiveUnitPrice,
        availability:
          product.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
    });
    return () => {
      script?.remove();
    };
  }, [product, productName, productDescription, productSubcategory, effectiveUnitPrice]);

  function handleAdd() {
    onAddToCart({
      product,
      size: selectedSize,
      color: isApparel ? selectedColor : undefined,
      garmentType: isApparel ? selectedGarment : undefined,
      craftMethod: isApparel ? selectedCraft : undefined,
      unitPriceOverride: isApparel ? effectiveUnitPrice : undefined,
      quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  }

  const availableColors: TShirtColor[] =
    product.colors && product.colors.length > 0
      ? product.colors.filter((c) => c !== 'custom')
      : isApparel
        ? ['white', 'black', 'sea-blue', 'red']
        : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#5E684B] hover:text-[#263214] mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{trEnFr(lang, 'Koleksiyona Dön', 'Back to Collection', 'Retour à la collection')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Sticky Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="border border-[#DDE3CE] bg-[#F2F4EB] overflow-hidden">
            {template && activeImageIdx === 0 ? (
              <TShirtLiveMockup
                garmentType={selectedGarment}
                color={selectedColor}
                side="front"
                elements={template.frontElements}
                alt={productName}
              />
            ) : (
              <div className="aspect-[4/3] w-full">
                <SafeImage
                  src={product.images[activeImageIdx] || product.images[0]}
                  alt={productName}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`w-20 h-20 border overflow-hidden ${
                    activeImageIdx === i ? 'border-[#587223]' : 'border-[#DDE3CE] opacity-70'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${productName} ${trEnFr(lang, 'görsel', 'image', 'photo')} ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 border border-[#DDE3CE] bg-white p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-[#5E684B] mb-1.5">
              {productSubcategory} ·{' '}
              {product.stock > 0
                ? trEnFr(
                    lang,
                    `Stokta (${product.stock} adet)`,
                    `In Stock (${product.stock})`,
                    `En stock (${product.stock})`
                  )
                : trEnFr(lang, 'Stok Tükendi', 'Out of Stock', 'Épuisé')}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#263214] leading-tight mb-3">
              {productName}
            </h1>
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#263214]">
                {formatPrice(effectiveUnitPrice, currency, lang, pricing.exchangeRates)}
              </span>
              {product.compareAtPrice && garmentSurcharge === 0 && craftSurcharge === 0 && (
                <span className="text-sm text-[#7D8768] line-through">
                  {formatPrice(product.compareAtPrice, currency, lang, pricing.exchangeRates)}
                </span>
              )}
              <span className="text-xs text-[#5E684B]">
                {trEnFr(lang, 'KDV Dahil', 'VAT Included', 'TTC')}
              </span>
            </div>
          </div>

          <p className="text-sm text-[#4A5438] leading-relaxed">{productDescription}</p>

          {/* Garment Selector (Apparel) */}
          {isApparel && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#263214]">
                {trEnFr(lang, 'Ürün Modeli', 'Garment Model', 'Modèle de vêtement')}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['tshirt', 'sweatshirt', 'hoodie'] as GarmentType[]).map((g) => {
                  const extra = pricing.garmentSurcharges?.[g] || 0;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setSelectedGarment(g);
                        setActiveImageIdx(0);
                      }}
                      className={`py-2 px-2 text-xs font-medium border text-center transition-colors ${
                        selectedGarment === g
                          ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                          : 'bg-white text-[#263214] border-[#D4DCC1] hover:border-[#587223]'
                      }`}
                    >
                      <span className="block">{localizeGarmentType(g, lang)}</span>
                      {extra > 0 && (
                        <span className="block text-[10px] opacity-80 tabular-nums">
                          +{formatPrice(extra, currency, lang, pricing.exchangeRates)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Craft Method Selector (Pressing vs Sewing) */}
          {isApparel && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#263214]">
                {trEnFr(lang, 'İşçilik Yöntemi', 'Application Method', 'Technique de personnalisation')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['pressing', 'sewing'] as CraftMethod[]).map((method) => {
                  const diff =
                    method === 'sewing'
                      ? Math.max(0, (pricing.sewingFee || 0) - (pricing.pressingFee || 0))
                      : 0;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSelectedCraft(method)}
                      className={`py-2 px-3 text-xs font-medium border text-left transition-colors ${
                        selectedCraft === method
                          ? 'bg-[#F2F4EB] border-[#587223] text-[#263214]'
                          : 'bg-white border-[#D4DCC1] text-[#5E684B] hover:border-[#587223]'
                      }`}
                    >
                      <span className="block font-semibold">{localizeCraftMethod(method, lang)}</span>
                      <span className="block text-[10px] text-[#5E684B] tabular-nums">
                        {diff > 0
                          ? `+${formatPrice(diff, currency, lang, pricing.exchangeRates)}`
                          : trEnFr(lang, 'Standart', 'Included', 'Inclus')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Color Selector */}
          {availableColors.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#263214]">
                {trEnFr(lang, 'Renk', 'Color', 'Couleur')}:{' '}
                <span className="text-[#5E684B]">{localizeColorLabel(selectedColor, lang)}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {availableColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c);
                      setActiveImageIdx(0);
                    }}
                    className={`px-3 py-2 text-xs font-medium border flex items-center gap-2 transition-colors ${
                      selectedColor === c
                        ? 'border-[#587223] bg-[#F2F4EB] text-[#263214]'
                        : 'border-[#D4DCC1] text-[#4A5438] hover:border-[#587223]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#BFC9A8]"
                      style={{ backgroundColor: resolveGarmentHex(c) }}
                    />
                    <span>{localizeColorLabel(c, lang)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#263214]">
              {trEnFr(lang, 'Beden / Ebat', 'Size / Dimensions', 'Taille / Dimensions')}
            </span>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] px-3.5 py-2 text-xs font-medium border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                      : 'bg-white text-[#263214] border-[#D4DCC1] hover:border-[#587223]'
                  }`}
                >
                  {size === 'Standart'
                    ? trEnFr(lang, 'Standart', 'Standard', 'Standard')
                    : size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Primary CTAs */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#D4DCC1]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label={trEnFr(lang, 'Adedi azalt', 'Decrease quantity', 'Diminuer la quantité')}
                  className="px-3.5 py-2.5 text-sm hover:bg-[#F2F4EB]"
                >
                  −
                </button>
                <span className="px-4 py-2.5 text-sm font-mono tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 20, q + 1))}
                  aria-label={trEnFr(lang, 'Adedi artır', 'Increase quantity', 'Augmenter la quantité')}
                  className="px-3.5 py-2.5 text-sm hover:bg-[#F2F4EB]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAdd}
                className="flex-1 py-3 px-5 bg-[#587223] text-[#FAFBF6] text-sm font-medium hover:bg-[#435818] transition-colors disabled:opacity-40 inline-flex items-center justify-center gap-2"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{trEnFr(lang, 'Sepete Eklendi', 'Added to Bag', 'Ajouté au panier')}</span>
                  </>
                ) : (
                  <span>
                    {trEnFr(lang, 'Sepete Ekle', 'Add to Bag', 'Ajouter')} ·{' '}
                    {formatPrice(effectiveUnitPrice * quantity, currency, lang, pricing.exchangeRates)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={
                  isWished
                    ? trEnFr(lang, 'Favorilerden çıkar', 'Remove from wishlist', 'Retirer des favoris')
                    : trEnFr(lang, 'Favorilere ekle', 'Add to wishlist', 'Ajouter aux favoris')
                }
                className="p-3 border border-[#D4DCC1] hover:border-[#587223] transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${isWished ? 'fill-[#587223] text-[#587223]' : 'text-[#263214]'}`}
                />
              </button>
            </div>

            {template && onCustomizeTemplate && (
              <button
                type="button"
                onClick={() => onCustomizeTemplate(template, selectedColor)}
                className="w-full py-3 px-4 border border-[#587223] text-[#587223] text-xs font-semibold hover:bg-[#F2F4EB] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {trEnFr(
                    lang,
                    'Stüdyoda Özelleştir (Ön, Arka, Kollar & Özel Renk)',
                    'Customize in Studio (Front, Back, Sleeves & Custom Color)',
                    'Personnaliser dans le Studio (Devant, Dos, Manches & Couleur)'
                  )}
                </span>
              </button>
            )}
          </div>

          {/* Product Details */}
          <div className="pt-5 border-t border-[#EAEEE0] space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#263214] font-sans">
              {trEnFr(lang, 'Ürün Özellikleri', 'Product Specifications', 'Caractéristiques')}
            </h2>
            {product.fabric && (
              <p className="text-xs text-[#4A5438]">
                <strong className="text-[#263214]">
                  {trEnFr(lang, 'Kumaş', 'Fabric', 'Tissu')}:
                </strong>{' '}
                {lang === 'tr'
                  ? product.fabric
                  : lang === 'en'
                    ? '100% Natural Combed Cotton'
                    : '100 % Coton Peigné Naturel'}
              </p>
            )}
            <ul className="space-y-1.5 text-xs text-[#4A5438]">
              {product.details.map((d, idx) => (
                <li key={idx}>· {d}</li>
              ))}
            </ul>
          </div>

          {/* Trust & Return Info */}
          <div className="pt-5 border-t border-[#EAEEE0] space-y-2.5 text-xs text-[#5E684B]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 shrink-0 text-[#587223] mt-0.5" />
              <span>
                {trEnFr(
                  lang,
                  `${formatPrice(pricing.freeShippingThreshold, currency, lang, pricing.exchangeRates)} üzeri siparişlerde ücretsiz kargo. Takip numaralı güvenli teslimat.`,
                  `Complimentary shipping over ${formatPrice(pricing.freeShippingThreshold, currency, lang, pricing.exchangeRates)}. Safe tracked delivery.`,
                  `Livraison offerte dès ${formatPrice(pricing.freeShippingThreshold, currency, lang, pricing.exchangeRates)}. Envoi suivi sécurisé.`
                )}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#587223] mt-0.5" />
              <span>
                {product.category === 'baby'
                  ? trEnFr(
                      lang,
                      'Standart ürünlerde teslimden itibaren 14 gün içinde kolay iade ve değişim.',
                      '14-day hassle-free return and exchange on standard baby textile products.',
                      'Retour ou échange facile sous 14 jours pour les articles bébé standards.'
                    )
                  : trEnFr(
                      lang,
                      'Kişiselleştirilen ürünlerde yalnızca üretim/baskı/dikiş kusuru halinde iade ve değişim yapılır.',
                      'Personalized items are eligible for replacement or refund in case of production, print, or sewing defects.',
                      'Les pièces personnalisées sont échangées ou remboursées en cas de défaut de fabrication.'
                    )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
