import { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import type {
  BootstrapPayload,
  CartItem,
  CraftMethod,
  Currency,
  CustomTShirtDesign,
  CustomerUser,
  DesignTemplate,
  GarmentType,
  Language,
  Product,
  TShirtColor,
} from './types';
import {
  SEED_ARTWORKS,
  SEED_DISCOUNTS,
  SEED_FAQS,
  SEED_FONTS,
  SEED_LEGAL_DOCS,
  SEED_LIBRARY_PICTURES,
  SEED_PRICING,
  SEED_PRODUCTS,
  SEED_SITE_CONTENT,
  SEED_TEMPLATES,
} from './data/seedData';
import { trEnFr } from './i18n/translations';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { CatalogPage } from './components/CatalogPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { TShirtDesigner } from './components/TShirtDesigner';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import {
  AboutPage,
  AccountModal,
  ContactPage,
  LegalPage,
  OrderTrackPage,
  SearchModal,
} from './components/SecondaryPages';
import { CustomerDashboardPage } from './components/CustomerDashboardPage';
import { AdminDashboard } from './components/AdminDashboard';

const CART_STORAGE_KEY = 'miniba_cart_v1';
const WISHLIST_STORAGE_KEY = 'miniba_wishlist_v1';
const LANG_STORAGE_KEY = 'miniba_lang_v1';
const CURRENCY_STORAGE_KEY = 'miniba_currency_v1';

const FALLBACK_BOOTSTRAP: BootstrapPayload = {
  products: SEED_PRODUCTS,
  pricing: SEED_PRICING,
  artworks: SEED_ARTWORKS,
  libraryPictures: SEED_LIBRARY_PICTURES,
  templates: SEED_TEMPLATES,
  fonts: SEED_FONTS,
  discounts: SEED_DISCOUNTS,
  faqs: SEED_FAQS,
  legalDocs: SEED_LEGAL_DOCS,
  siteContent: SEED_SITE_CONTENT,
  reviews: [],
  integrations: {
    waveConfigured: false,
    cargoApiConfigured: false,
    cargoProviderName: 'Yurtiçi / Aras / MNG Kargo',
  },
};

function parseRouteFromPath(pathname: string): { route: AppRoute; param?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { route: 'home' };
  if (clean === '/miniba-bebek') return { route: 'baby' };
  if (clean === '/kisiye-ozel-tisortler') return { route: 'custom-tshirts' };
  if (clean === '/kendin-tasarla') return { route: 'designer' };
  if (clean === '/hazir-tasarimlar') return { route: 'ready-designs' };
  if (clean === '/hakkimizda') return { route: 'about' };
  if (clean === '/iletisim') return { route: 'contact' };
  if (clean === '/odeme') return { route: 'checkout' };
  if (clean === '/siparis-takip') return { route: 'track' };
  if (clean === '/favoriler') return { route: 'wishlist' };
  if (clean === '/hesabim') return { route: 'account' };
  if (clean === '/admin') return { route: 'admin' };
  if (clean.startsWith('/urun/')) return { route: 'product', param: clean.slice(6) };
  if (clean.startsWith('/yasal/')) return { route: 'legal', param: clean.slice(7) };
  return { route: 'home' };
}

function buildPathForRoute(route: AppRoute, param?: string): string {
  switch (route) {
    case 'home':
      return '/';
    case 'baby':
      return '/miniba-bebek';
    case 'custom-tshirts':
      return '/kisiye-ozel-tisortler';
    case 'designer':
      return '/kendin-tasarla';
    case 'ready-designs':
      return '/hazir-tasarimlar';
    case 'product':
      return `/urun/${param || ''}`;
    case 'about':
      return '/hakkimizda';
    case 'contact':
      return '/iletisim';
    case 'checkout':
      return '/odeme';
    case 'track':
      return '/siparis-takip';
    case 'wishlist':
      return '/favoriler';
    case 'legal':
      return `/yasal/${param || 'kvkk'}`;
    case 'account':
      return '/hesabim';
    case 'admin':
      return '/admin';
  }
}

export default function App() {
  const initialLocation = parseRouteFromPath(window.location.pathname);
  const [route, setRoute] = useState<AppRoute>(initialLocation.route);
  const [routeParam, setRouteParam] = useState<string | undefined>(initialLocation.param);

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'tr' || saved === 'en' || saved === 'fr') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [currency, setCurrency] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved === 'TRY' || saved === 'USD' || saved === 'EUR') return saved;
    } catch {
      // ignore storage errors
    }
    return 'TRY';
  });

  const [storeData, setStoreData] = useState<BootstrapPayload>(FALLBACK_BOOTSTRAP);

  // Persistent Cart & Wishlist
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedDiscountCode, setAppliedDiscountCode] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // First-party customer tab session (kept in sessionStorage so refreshing /hesabim preserves dashboard view; Google OAuth stays strictly in-memory)
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(() => {
    try {
      const raw = sessionStorage.getItem('miniba_customer_user_v1');
      return raw ? (JSON.parse(raw) as CustomerUser) : null;
    } catch {
      return null;
    }
  });
  const [customerToken, setCustomerToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('miniba_customer_token_v1');
    } catch {
      return null;
    }
  });
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (customerUser && customerToken) {
        sessionStorage.setItem('miniba_customer_user_v1', JSON.stringify(customerUser));
        sessionStorage.setItem('miniba_customer_token_v1', customerToken);
      } else {
        sessionStorage.removeItem('miniba_customer_user_v1');
        sessionStorage.removeItem('miniba_customer_token_v1');
      }
    } catch {
      // ignore storage errors
    }
  }, [customerUser, customerToken]);

  // Active designer preload
  const [designerInitialDesign, setDesignerInitialDesign] = useState<CustomTShirtDesign | null>(null);
  const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const json = (await res.json()) as BootstrapPayload;
        setStoreData({
          ...FALLBACK_BOOTSTRAP,
          ...json,
          libraryPictures:
            json.libraryPictures && json.libraryPictures.length > 0
              ? json.libraryPictures
              : SEED_LIBRARY_PICTURES,
        });
      }
    } catch {
      // Keep fallback seed data if backend temporarily unavailable
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota error
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore quota error
    }
  }, [wishlistIds]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setRoute(parsed.route);
      setRouteParam(parsed.param);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(nextRoute: AppRoute, param?: string) {
    const nextPath = buildPathForRoute(nextRoute, param);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    setRouteParam(param);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function handleToggleWishlist(productId: string) {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }

  function handleAddStandardProduct(opts: {
    product: Product;
    size: string;
    color?: TShirtColor;
    garmentType?: GarmentType;
    craftMethod?: CraftMethod;
    unitPriceOverride?: number;
    quantity: number;
  }) {
    const key = `std-${opts.product.id}-${opts.size}-${opts.color || 'default'}-${opts.garmentType || 'std'}-${opts.craftMethod || 'std'}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === key);
      if (existing) {
        return prev.map((i) =>
          i.id === key ? { ...i, quantity: i.quantity + opts.quantity } : i
        );
      }
      return [
        ...prev,
        {
          id: key,
          kind: 'standard',
          productId: opts.product.id,
          name: opts.product.name,
          image: opts.product.images[0],
          unitPrice: opts.unitPriceOverride ?? opts.product.price,
          quantity: opts.quantity,
          size: opts.size,
          color: opts.color,
          garmentType: opts.garmentType,
          craftMethod: opts.craftMethod,
        },
      ];
    });
    setCartOpen(true);
  }

  function handleQuickAddProduct(product: Product) {
    handleAddStandardProduct({
      product,
      size: product.sizes[0] || 'Standart',
      color: product.colors?.[0],
      garmentType: product.category === 'ready-tshirt' ? product.garmentTypes?.[0] || 'tshirt' : undefined,
      craftMethod: product.category === 'ready-tshirt' ? 'pressing' : undefined,
      quantity: 1,
    });
  }

  function handleCustomizeTemplate(template: DesignTemplate, overrideColor?: TShirtColor) {
    const preloaded: CustomTShirtDesign = {
      id: `des-${Date.now()}`,
      name: template.name,
      garmentType: template.defaultGarment || 'tshirt',
      craftMethod: 'pressing',
      color: overrideColor || template.defaultColor,
      size: 'M',
      quantity: 1,
      frontElements: template.frontElements.map((el, idx) => ({
        ...el,
        id: `tpl-${Date.now()}-${idx}`,
      })),
      backElements: template.backElements.map((el, idx) => ({
        ...el,
        id: `tplb-${Date.now()}-${idx}`,
      })),
      leftArmElements: [],
      rightArmElements: [],
      printAreaCm: storeData.pricing.printAreaCm,
      targetDpi: storeData.pricing.targetDpi,
      requiresApproval: false,
      updatedAt: new Date().toISOString(),
    };
    setEditingCartItemId(null);
    setDesignerInitialDesign(preloaded);
    navigate('designer');
  }

  function handleAddCustomDesignToCart(
    design: CustomTShirtDesign,
    unitPrice: number,
    existingCartItemId?: string | null
  ) {
    const newItem: CartItem = {
      id: existingCartItemId || `custom-${design.id}-${Date.now()}`,
      kind: 'custom-tshirt',
      name: design.name,
      image: design.frontPreviewDataUrl || '',
      unitPrice,
      quantity: design.quantity,
      size: design.size,
      color: design.color,
      customColorHex: design.customColorHex,
      garmentType: design.garmentType,
      craftMethod: design.craftMethod,
      customDesign: design,
    };

    setCart((prev) => {
      if (existingCartItemId) {
        return prev.map((it) => (it.id === existingCartItemId ? newItem : it));
      }
      return [...prev, newItem];
    });
    setEditingCartItemId(null);
    setCartOpen(true);
  }

  function handleEditCustomDesignFromCart(item: CartItem) {
    if (!item.customDesign) return;
    setDesignerInitialDesign(item.customDesign);
    setEditingCartItemId(item.id);
    setCartOpen(false);
    navigate('designer');
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const activeProduct =
    route === 'product' && routeParam
      ? storeData.products.find((p) => p.slug === routeParam)
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF6] text-[#263214]">
      <Navbar
        currentRoute={route}
        onNavigate={(r, p) => {
          if (r === 'designer' && editingCartItemId) {
            setEditingCartItemId(null);
          }
          navigate(r, p);
        }}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
        isLoggedIn={Boolean(customerUser)}
        lang={lang}
        onSelectLang={setLang}
        currency={currency}
        onSelectCurrency={setCurrency}
        siteContent={storeData.siteContent}
      />

      <div className="flex-1">
        {route === 'home' && (
          <HomePage
            products={storeData.products}
            templates={storeData.templates}
            reviews={storeData.reviews}
            siteContent={storeData.siteContent}
            pricing={storeData.pricing}
            lang={lang}
            currency={currency}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
            onOpenProduct={(slug) => navigate('product', slug)}
            onCustomizeTemplate={(tpl) => handleCustomizeTemplate(tpl)}
            onQuickAddProduct={handleQuickAddProduct}
            onReviewSubmitted={loadBootstrap}
          />
        )}

        {(route === 'baby' ||
          route === 'custom-tshirts' ||
          route === 'ready-designs' ||
          route === 'wishlist') && (
          <CatalogPage
            mode={route}
            products={storeData.products}
            templates={storeData.templates}
            pricing={storeData.pricing}
            lang={lang}
            currency={currency}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={(slug) => navigate('product', slug)}
            onQuickAddProduct={handleQuickAddProduct}
            onCustomizeTemplate={(tpl) => handleCustomizeTemplate(tpl)}
            onNavigate={navigate}
          />
        )}

        {route === 'product' && activeProduct && (
          <ProductDetailPage
            product={activeProduct}
            template={
              activeProduct.readyTemplateId
                ? storeData.templates.find((t) => t.id === activeProduct.readyTemplateId)
                : undefined
            }
            pricing={storeData.pricing}
            lang={lang}
            currency={currency}
            isWished={wishlistIds.includes(activeProduct.id)}
            onToggleWishlist={handleToggleWishlist}
            onBack={() =>
              navigate(activeProduct.category === 'baby' ? 'baby' : 'ready-designs')
            }
            onAddToCart={handleAddStandardProduct}
            onCustomizeTemplate={(tpl, col) => handleCustomizeTemplate(tpl, col)}
          />
        )}

        {route === 'product' && !activeProduct && (
          <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
            <h1 className="font-editorial text-3xl text-[#263214]">
              {trEnFr(lang, 'Ürün bulunamadı.', 'Product not found.', 'Produit introuvable.')}
            </h1>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-6 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors"
            >
              {trEnFr(lang, 'Ana Sayfaya Dön', 'Back to Home', 'Retour à l’accueil')}
            </button>
          </div>
        )}

        {route === 'designer' && (
          <TShirtDesigner
            pricing={storeData.pricing}
            artworks={storeData.artworks}
            libraryPictures={storeData.libraryPictures || SEED_LIBRARY_PICTURES}
            templates={storeData.templates}
            fonts={storeData.fonts}
            lang={lang}
            currency={currency}
            initialDesign={designerInitialDesign}
            editingCartItemId={editingCartItemId}
            onAddToCart={handleAddCustomDesignToCart}
            onCancelEdit={() => {
              setEditingCartItemId(null);
              setDesignerInitialDesign(null);
            }}
          />
        )}

        {route === 'checkout' && (
          <CheckoutPage
            items={cart}
            pricing={storeData.pricing}
            discounts={storeData.discounts}
            appliedDiscountCode={appliedDiscountCode}
            integrations={storeData.integrations}
            siteContent={storeData.siteContent}
            lang={lang}
            currency={currency}
            customerUser={customerUser}
            customerToken={customerToken}
            onBack={() => navigate('home')}
            onOpenLegal={(slug) => navigate('legal', slug)}
            onOpenDashboard={() => navigate('account')}
            onOrderCompleted={() => {
              setCart([]);
              setAppliedDiscountCode('');
              loadBootstrap();
            }}
          />
        )}

        {route === 'about' && (
          <AboutPage siteContent={storeData.siteContent} faqs={storeData.faqs} lang={lang} />
        )}

        {route === 'contact' && (
          <ContactPage siteContent={storeData.siteContent} lang={lang} />
        )}

        {route === 'track' && (
          <OrderTrackPage lang={lang} currency={currency} pricing={storeData.pricing} />
        )}

        {route === 'legal' && (
          <LegalPage
            docs={storeData.legalDocs}
            activeSlug={routeParam || 'kvkk'}
            lang={lang}
            onSelectSlug={(slug) => navigate('legal', slug)}
          />
        )}

        {route === 'account' && (
          <CustomerDashboardPage
            user={customerUser}
            token={customerToken}
            lang={lang}
            currency={currency}
            pricing={storeData.pricing}
            onAuthenticated={(user, token) => {
              setCustomerUser(user);
              setCustomerToken(token);
            }}
            onLogout={async () => {
              if (customerToken) {
                await fetch('/api/auth/logout', {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${customerToken}` },
                }).catch(() => {});
              }
              setCustomerUser(null);
              setCustomerToken(null);
            }}
            onOpenTrack={() => navigate('track')}
            onStartDesigning={() => navigate('designer')}
          />
        )}

        {route === 'admin' && (
          <AdminDashboard
            adminToken={adminToken}
            lang={lang}
            currency={currency}
            onAdminTokenChange={setAdminToken}
            onStoreUpdated={loadBootstrap}
          />
        )}
      </div>

      {/* Hide Footer inside full-workspace Studio for spacious editing */}
      {route !== 'designer' && (
        <Footer
          siteContent={storeData.siteContent}
          legalDocs={storeData.legalDocs}
          lang={lang}
          onNavigate={navigate}
        />
      )}

      {/* Floating WhatsApp Support Shortcut */}
      {route !== 'designer' && (
        <a
          href={`https://wa.me/${storeData.siteContent.whatsappPhone}`}
          target="_blank"
          rel="noreferrer"
          aria-label={trEnFr(lang, 'WhatsApp destek hattı', 'WhatsApp support', 'Support WhatsApp')}
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#263214] text-[#FAFBF6] text-xs font-medium shadow-lg hover:bg-[#587223] transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">
            {trEnFr(lang, 'WhatsApp Destek', 'WhatsApp Support', 'WhatsApp Atelier')}
          </span>
        </a>
      )}

      {/* Global Drawers & Modals */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        pricing={storeData.pricing}
        discounts={storeData.discounts}
        appliedDiscountCode={appliedDiscountCode}
        lang={lang}
        currency={currency}
        onApplyDiscountCode={setAppliedDiscountCode}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(id, qty) =>
          setCart((prev) => prev.map((it) => (it.id === id ? { ...it, quantity: qty } : it)))
        }
        onRemoveItem={(id) => setCart((prev) => prev.filter((it) => it.id !== id))}
        onEditCustomDesign={handleEditCustomDesignFromCart}
        onProceedCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
      />

      <SearchModal
        open={searchOpen}
        products={storeData.products}
        templates={storeData.templates}
        lang={lang}
        currency={currency}
        pricing={storeData.pricing}
        onClose={() => setSearchOpen(false)}
        onOpenProduct={(slug) => navigate('product', slug)}
        onCustomizeTemplate={(tpl) => handleCustomizeTemplate(tpl)}
      />

      <AccountModal
        open={accountOpen}
        user={customerUser}
        token={customerToken}
        lang={lang}
        currency={currency}
        pricing={storeData.pricing}
        onClose={() => setAccountOpen(false)}
        onAuthenticated={(user, token) => {
          setCustomerUser(user);
          setCustomerToken(token);
        }}
        onLogout={async () => {
          if (customerToken) {
            await fetch('/api/auth/logout', {
              method: 'POST',
              headers: { Authorization: `Bearer ${customerToken}` },
            }).catch(() => {});
          }
          setCustomerUser(null);
          setCustomerToken(null);
        }}
        onOpenTrack={() => navigate('track')}
        onOpenDashboard={() => navigate('account')}
        onOpenAdmin={() => navigate('admin')}
      />
    </div>
  );
}
