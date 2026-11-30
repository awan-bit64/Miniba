import { useMemo, useState } from 'react';
import { ArrowRight, Heart, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Currency, DesignTemplate, Language, PricingConfig, Product } from '../types';
import {
  formatPrice,
  localizeCategory,
  localizeProductDescription,
  localizeProductName,
  trEnFr,
} from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { TShirtLiveMockup } from './TShirtLiveMockup';
import type { AppRoute } from './Navbar';

interface CatalogPageProps {
  mode: 'baby' | 'custom-tshirts' | 'ready-designs' | 'wishlist';
  products: Product[];
  templates: DesignTemplate[];
  pricing: PricingConfig;
  lang: Language;
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAddProduct: (product: Product) => void;
  onCustomizeTemplate: (template: DesignTemplate) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CatalogPage({
  mode,
  products,
  templates,
  pricing,
  lang,
  currency,
  wishlistIds,
  onToggleWishlist,
  onOpenProduct,
  onQuickAddProduct,
  onCustomizeTemplate,
  onNavigate,
}: CatalogPageProps) {
  const [search, setSearch] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('Tümü');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const baseProducts = useMemo(() => {
    if (mode === 'baby') return products.filter((p) => p.category === 'baby');
    if (mode === 'ready-designs' || mode === 'custom-tshirts') {
      return products.filter((p) => p.category === 'ready-tshirt');
    }
    return products.filter((p) => wishlistIds.includes(p.id));
  }, [mode, products, wishlistIds]);

  const subcategories = useMemo(() => {
    const set = new Set<string>(baseProducts.map((p) => p.subcategory));
    return ['Tümü', ...Array.from(set)];
  }, [baseProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = baseProducts.filter((p) => {
      const matchesSub =
        selectedSubcategory === 'Tümü' || p.subcategory === selectedSubcategory;
      const locName = localizeProductName(p, lang).toLowerCase();
      const locDesc = localizeProductDescription(p, lang).toLowerCase();
      const locSub = localizeCategory(p.subcategory, lang).toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        locName.includes(q) ||
        locDesc.includes(q) ||
        locSub.includes(q);
      return matchesSub && matchesSearch;
    });
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [baseProducts, search, selectedSubcategory, sortBy, lang]);

  const headerMeta = {
    baby: {
      kicker: trEnFr(
        lang,
        'El Yapımı · %100 Pamuk · Doğal Bebek Tekstili',
        'Handmade · 100% Cotton · Natural Baby Textiles',
        'Fait Main · 100 % Coton · Textiles Bébé Naturels'
      ),
      title: trEnFr(lang, 'Miniba Bebek Koleksiyonu', 'Miniba Baby Collection', 'Collection Miniba Bébé'),
      subtitle: trEnFr(
        lang,
        'Bebeklerin hassas cildine uygun, nefes alabilen pamuklu kumaşlardan el emeğiyle hazırlanan Miniba Masal uyku setleri, müslin battaniyeler ve bebek çarşafları.',
        'Handmade from breathable 100% natural cotton fabrics suited to delicate baby skin: Miniba Masal sleep sets, muslin blankets, and crib sheets.',
        'Confectionnés à la main en coton naturel respirant pour la peau sensible de bébé : parures Miniba Masal, couvertures en mousseline et draps.'
      ),
    },
    'custom-tshirts': {
      kicker: trEnFr(
        lang,
        'Kişiye Özel Tasarım · Tişört, Sweatshirt & Hoodie',
        'Personalized Apparel · T-Shirts, Sweatshirts & Hoodies',
        'Vêtements Personnalisés · T-Shirts, Sweatshirts & Hoodies'
      ),
      title: trEnFr(lang, 'Kişiye Özel Giyim', 'Custom Apparel', 'Vêtements Personnalisés'),
      subtitle: trEnFr(
        lang,
        'İster sıfırdan kendi tasarımını oluştur, ister aşağıdaki hazır tasarımlardan birini seçip ürün tipini, rengini, baskı veya dikiş yöntemini özelleştir.',
        'Start from a blank T-shirt, sweatshirt, or hoodie in our studio, or pick any curated design below and customize colors, sleeves, and craft method.',
        'Créez depuis zéro sur un t-shirt, sweatshirt ou hoodie dans notre studio, ou personnalisez nos modèles prêts avec couleur, manches et pressage ou broderie.'
      ),
    },
    'ready-designs': {
      kicker: trEnFr(
        lang,
        'Özelleştirilebilir Hazır Koleksiyon',
        'Customizable Ready-Made Collection',
        'Collection Prête Personnalisable'
      ),
      title: trEnFr(lang, 'Hazır Tasarımlar', 'Ready-Made Designs', 'Modèles Prêts'),
      subtitle: trEnFr(
        lang,
        'Atölyemizin seçkin tipografi, çift, aile, doğum günü ve pati dostu tasarımları. Her tasarım stüdyoda tişört, sweatshirt veya hoodie olarak özelleştirilebilir.',
        'Curated typography, couples, family, birthday, and pet-themed designs — order as-is or open in our Design Studio on a T-shirt, sweatshirt, or hoodie.',
        'Nos créations typographiques, duo, famille, anniversaire et animaux — prêtes à commander ou à personnaliser dans le studio.'
      ),
    },
    wishlist: {
      kicker: trEnFr(lang, 'Kayıtlı Seçkiniz', 'Your Saved Selection', 'Votre Sélection'),
      title: trEnFr(lang, 'Favori Ürünlerim', 'My Wishlist', 'Mes Favoris'),
      subtitle: trEnFr(
        lang,
        'Beğendiğiniz Miniba Bebek ürünleri ve hazır tasarım giyim parçaları burada saklanır.',
        'Your saved Miniba Baby pieces and ready-made apparel designs are stored here.',
        'Vos articles Miniba Bébé et modèles prêts enregistrés apparaissent ici.'
      ),
    },
  }[mode];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="pb-10 border-b border-[#DDE3CE] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.16em] text-[#587223] uppercase font-medium mb-2">
            {headerMeta.kicker}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#263214] mb-3">
            {headerMeta.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4A5438] leading-relaxed">
            {headerMeta.subtitle}
          </p>
        </div>

        {(mode === 'custom-tshirts' || mode === 'ready-designs') && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="text-xs text-[#5E684B] tabular-nums">
              {trEnFr(lang, 'Tişört başlangıç', 'T-Shirts from', 'T-Shirts dès')}:{' '}
              <strong className="text-[#263214]">
                {formatPrice(pricing.whiteBasePrice, currency, lang, pricing.exchangeRates)}
              </strong>{' '}
              · {trEnFr(lang, 'Hoodie', 'Hoodies', 'Hoodies')}:{' '}
              <strong className="text-[#263214]">
                {formatPrice(
                  pricing.whiteBasePrice + (pricing.garmentSurcharges?.hoodie || 0),
                  currency,
                  lang,
                  pricing.exchangeRates
                )}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('designer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors whitespace-nowrap shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {trEnFr(lang, 'Sıfırdan Kendin Tasarla', 'Design From Scratch', 'Créer sur mesure')}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {baseProducts.length > 0 && (
        <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EAEEE0]">
          <div className="flex flex-wrap items-center gap-2">
            {subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcategory(sub)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedSubcategory === sub
                    ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                    : 'bg-[#EEF2E3] text-[#4A5438] hover:bg-[#E1E8CF]'
                }`}
              >
                {localizeCategory(sub, lang)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#5E684B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <label htmlFor="catalog-search" className="sr-only">
                {trEnFr(lang, 'Koleksiyon içinde ara', 'Search collection', 'Rechercher dans la collection')}
              </label>
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={trEnFr(lang, 'Koleksiyonda ara...', 'Search collection...', 'Rechercher...')}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs text-[#263214] placeholder:text-[#7D8768] focus:outline-none focus:border-[#587223]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5E684B] hidden sm:block" />
              <label htmlFor="catalog-sort" className="sr-only">
                {trEnFr(lang, 'Sıralama', 'Sort by', 'Trier par')}
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs text-[#263214] focus:outline-none focus:border-[#587223]"
              >
                <option value="featured">{trEnFr(lang, 'Öne Çıkanlar', 'Featured', 'En vedette')}</option>
                <option value="price-asc">{trEnFr(lang, 'Fiyat: Artan', 'Price: Low to High', 'Prix : croissant')}</option>
                <option value="price-desc">{trEnFr(lang, 'Fiyat: Azalan', 'Price: High to Low', 'Prix : décroissant')}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <p className="font-editorial text-2xl text-[#263214]">
            {mode === 'wishlist'
              ? trEnFr(lang, 'Favori listeniz henüz boş.', 'Your wishlist is currently empty.', 'Votre liste de favoris est vide.')
              : trEnFr(lang, 'Aramanızla eşleşen ürün bulunamadı.', 'No products matched your search.', 'Aucun article ne correspond à votre recherche.')}
          </p>
          <button
            type="button"
            onClick={() => {
              if (mode === 'wishlist') onNavigate('baby');
              else {
                setSearch('');
                setSelectedSubcategory('Tümü');
              }
            }}
            className="px-6 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors"
          >
            {mode === 'wishlist'
              ? trEnFr(lang, 'Koleksiyonları Keşfet', 'Explore Collections', 'Découvrir les collections')
              : trEnFr(lang, 'Filtreleri Temizle', 'Clear Filters', 'Effacer les filtres')}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => {
            const wished = wishlistIds.includes(product.id);
            const matchedTemplate = product.readyTemplateId
              ? templates.find((t) => t.id === product.readyTemplateId)
              : undefined;
            const prodName = localizeProductName(product, lang);
            const prodDesc = localizeProductDescription(product, lang);

            return (
              <article
                key={product.id}
                className="group shape-leaf border border-[#DDE3CE] bg-white flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative overflow-hidden bg-[#F2F4EB]">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product.slug)}
                    className="block w-full text-left"
                    aria-label={trEnFr(
                      lang,
                      `${prodName} sayfasını aç`,
                      `Open ${prodName}`,
                      `Ouvrir ${prodName}`
                    )}
                  >
                    {matchedTemplate ? (
                      <TShirtLiveMockup
                        garmentType={matchedTemplate.defaultGarment || 'tshirt'}
                        color={matchedTemplate.defaultColor}
                        side="front"
                        elements={matchedTemplate.frontElements}
                        alt={prodName}
                      />
                    ) : (
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <SafeImage
                          src={product.images[0]}
                          alt={prodName}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={
                      wished
                        ? trEnFr(
                            lang,
                            `${prodName} favorilerden çıkar`,
                            `Remove ${prodName} from wishlist`,
                            `Retirer ${prodName} des favoris`
                          )
                        : trEnFr(
                            lang,
                            `${prodName} favorilere ekle`,
                            `Add ${prodName} to wishlist`,
                            `Ajouter ${prodName} aux favoris`
                          )
                    }
                    className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 text-[#263214] hover:bg-white shadow-sm transition-colors flex items-center justify-center"
                  >
                    <Heart
                      className={`w-4 h-4 ${wished ? 'fill-[#587223] text-[#587223]' : ''}`}
                      strokeWidth={1.6}
                    />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#5E684B] mb-1">
                      {localizeCategory(product.subcategory, lang)} ·{' '}
                      {product.stock > 0
                        ? trEnFr(lang, 'Stokta', 'In Stock', 'En stock')
                        : trEnFr(lang, 'Tükendi', 'Out of Stock', 'Épuisé')}
                    </p>
                    <h2 className="text-base font-semibold text-[#263214] mb-2 font-sans">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product.slug)}
                        className="text-left hover:underline"
                      >
                        {prodName}
                      </button>
                    </h2>
                    <p className="text-xs text-[#4A5438] line-clamp-2 leading-relaxed mb-4">
                      {prodDesc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EAEEE0] space-y-3">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[15px] font-semibold text-[#263214]">
                          {formatPrice(product.price, currency, lang, pricing.exchangeRates)}
                        </span>
                        {product.compareAtPrice && (
                          <span className="text-xs text-[#7D8768] line-through">
                            {formatPrice(product.compareAtPrice, currency, lang, pricing.exchangeRates)}
                          </span>
                        )}
                      </div>
                      {product.isPricePlaceholder && (
                        <span className="text-[10px] text-[#7D8768]">
                          {trEnFr(lang, 'Panelden düzenlenebilir', 'Editable in Admin', 'Modifiable en admin')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onQuickAddProduct(product)}
                        className="flex-1 py-2.5 px-4 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        {trEnFr(lang, 'Sepete Ekle', 'Add to Cart', 'Ajouter au panier')}
                      </button>
                      {matchedTemplate && (
                        <button
                          type="button"
                          onClick={() => onCustomizeTemplate(matchedTemplate)}
                          className="py-2.5 px-4 rounded-full border border-[#587223] text-[#587223] text-xs font-medium hover:bg-[#F2F4EB] transition-colors whitespace-nowrap"
                        >
                          {trEnFr(lang, 'Özelleştir', 'Customize', 'Personnaliser')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
