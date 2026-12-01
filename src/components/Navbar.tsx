import { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import type { Currency, Language, SiteContent } from '../types';
import { TRANSLATIONS, trEnFr } from '../i18n/translations';
import { MinibaLogo } from './MinibaLogo';

export type AppRoute =
  | 'home'
  | 'baby'
  | 'custom-tshirts'
  | 'designer'
  | 'ready-designs'
  | 'product'
  | 'about'
  | 'contact'
  | 'checkout'
  | 'track'
  | 'wishlist'
  | 'legal'
  | 'account'
  | 'admin';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, param?: string) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  isLoggedIn: boolean;
  lang: Language;
  onSelectLang: (lang: Language) => void;
  currency: Currency;
  onSelectCurrency: (currency: Currency) => void;
  siteContent: SiteContent;
}

const CURRENCY_OPTIONS: Array<{ id: Currency; symbol: string; label: string }> = [
  { id: 'TRY', symbol: '₺', label: 'TL' },
  { id: 'USD', symbol: '$', label: 'USD' },
  { id: 'EUR', symbol: '€', label: 'EUR' },
];

export function Navbar({
  currentRoute,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenSearch,
  onOpenAccount,
  isLoggedIn,
  lang,
  onSelectLang,
  currency,
  onSelectCurrency,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = (key: string) => TRANSLATIONS[lang][key] || key;

  // Focused 5-link top navigation for calm, gallery-grade clarity
  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'home', label: t('nav.home') },
    { route: 'baby', label: t('nav.baby') },
    { route: 'designer', label: t('nav.designer') },
    { route: 'ready-designs', label: t('nav.ready') },
    { route: 'about', label: t('nav.about') },
  ];

  const mobileNavItems: Array<{ route: AppRoute; label: string }> = [
    ...navItems,
    { route: 'custom-tshirts', label: t('nav.custom') },
    { route: 'contact', label: t('nav.contact') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F9FAF4]/92 backdrop-blur-md border-b border-[#E3E8D5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[70px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Medallion Logo + Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={
              mobileOpen
                ? trEnFr(lang, 'Menüyü kapat', 'Close menu', 'Fermer le menu')
                : trEnFr(lang, 'Menüyü aç', 'Open menu', 'Ouvrir le menu')
            }
            aria-expanded={mobileOpen}
            className="lg:hidden w-10 h-10 rounded-full inline-flex items-center justify-center text-[#263214] hover:bg-[#ECF0E2] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
              setMobileOpen(false);
            }}
            aria-label="Miniba Atelier"
            className="hover:opacity-90 transition-opacity"
          >
            <span className="sm:hidden">
              <MinibaLogo variant="dark" size="sm" />
            </span>
            <span className="hidden sm:inline-flex">
              <MinibaLogo variant="dark" size="md" />
            </span>
          </a>
        </div>

        {/* Zone 2: Clean Single-Line Editorial Navigation Links */}
        <nav
          aria-label={trEnFr(lang, 'Ana menü', 'Main navigation', 'Navigation principale')}
          className="hidden lg:flex items-center gap-6 xl:gap-8 text-[13.5px] font-medium text-[#4A5438]"
        >
          {navItems.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === 'designer' && currentRoute === 'custom-tshirts');
            return (
              <a
                key={item.route}
                href={`#/${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#263214] font-semibold'
                    : 'hover:text-[#263214]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 -translate-x-1/2 -bottom-0.5 h-[2px] rounded-full bg-[#587223] transition-all duration-200 ${
                    active ? 'w-5 opacity-100' : 'w-0 opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Sculpted Capsule Controls & Circular Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Capsule Switcher */}
          <div
            role="group"
            aria-label={trEnFr(lang, 'Dil seçimi', 'Language selector', 'Choix de la langue')}
            className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-[#EEF2E3] border border-[#DCE2CA] text-[11px] font-medium shrink-0"
          >
            {(['tr', 'en', 'fr'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-btn-${code}`}
                onClick={() => onSelectLang(code)}
                aria-pressed={lang === code}
                className={`px-2 py-1 rounded-full transition-all whitespace-nowrap uppercase ${
                  lang === code
                    ? 'bg-[#587223] text-[#FAFBF6] shadow-xs'
                    : 'text-[#5E684B] hover:text-[#263214]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Currency Capsule Switcher */}
          <div
            role="group"
            aria-label={trEnFr(lang, 'Para birimi', 'Currency selector', 'Devise')}
            className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-[#EEF2E3] border border-[#DCE2CA] text-[11px] font-medium shrink-0"
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`currency-btn-${opt.id}`}
                onClick={() => onSelectCurrency(opt.id)}
                aria-pressed={currency === opt.id}
                title={opt.label}
                className={`w-6 h-6 rounded-full inline-flex items-center justify-center transition-all whitespace-nowrap ${
                  currency === opt.id
                    ? 'bg-[#263214] text-[#FAFBF6]'
                    : 'text-[#5E684B] hover:text-[#263214]'
                }`}
              >
                {opt.symbol}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={trEnFr(lang, 'Ürün ara', 'Search products', 'Rechercher')}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#263214] hover:bg-[#ECF0E2] transition-colors"
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            aria-label={trEnFr(lang, `Favoriler (${wishlistCount})`, `Wishlist (${wishlistCount})`, `Favoris (${wishlistCount})`)}
            className="relative w-9 h-9 rounded-full items-center justify-center text-[#263214] hover:bg-[#ECF0E2] transition-colors hidden xl:inline-flex"
          >
            <Heart className="w-[17px] h-[17px]" strokeWidth={1.7} />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#587223] text-[#FAFBF6] text-[9px] font-mono tabular-nums inline-flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={
              isLoggedIn
                ? trEnFr(lang, 'Hesabım', 'My account', 'Mon compte')
                : trEnFr(lang, 'Giriş yap', 'Sign in', 'Connexion')
            }
            className="w-9 h-9 rounded-full items-center justify-center text-[#263214] hover:bg-[#ECF0E2] transition-colors hidden sm:inline-flex"
          >
            <User className="w-[17px] h-[17px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            data-testid="navbar-cart-btn"
            onClick={onOpenCart}
            aria-label={trEnFr(lang, `Sepet (${cartCount})`, `Bag (${cartCount})`, `Panier (${cartCount})`)}
            className="relative inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors shadow-xs whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span className="hidden md:inline">{trEnFr(lang, 'Sepet', 'Bag', 'Panier')}</span>
            <span className="font-mono tabular-nums text-[11px]">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E3E8D5] bg-[#F9FAF4] px-4 py-5">
          <nav aria-label={trEnFr(lang, 'Mobil menü', 'Mobile menu', 'Menu mobile')} className="flex flex-col space-y-1.5">
            {mobileNavItems.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  onNavigate(item.route);
                  setMobileOpen(false);
                }}
                className={`text-left px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                  currentRoute === item.route
                    ? 'bg-[#587223] text-[#FAFBF6]'
                    : 'text-[#263214] hover:bg-[#ECF0E2]'
                }`}
              >
                {item.label}
              </button>
            ))}

            {/* Mobile Language & Currency Capsules */}
            <div className="pt-4 mt-2 border-t border-[#E3E8D5] flex flex-wrap items-center justify-between gap-3 px-2">
              <div className="inline-flex p-0.5 rounded-full bg-[#EEF2E3] border border-[#DCE2CA] text-xs">
                {(['tr', 'en', 'fr'] as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectLang(code)}
                    className={`px-2.5 py-1 rounded-full uppercase ${
                      lang === code ? 'bg-[#587223] text-[#FAFBF6]' : 'text-[#5E684B]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <div className="inline-flex p-0.5 rounded-full bg-[#EEF2E3] border border-[#DCE2CA] text-xs">
                {CURRENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectCurrency(opt.id)}
                    className={`px-2.5 py-1 rounded-full ${
                      currency === opt.id ? 'bg-[#263214] text-[#FAFBF6]' : 'text-[#5E684B]'
                    }`}
                  >
                    {opt.symbol} {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 mt-2 border-t border-[#E3E8D5] flex items-center justify-between px-3">
              <button
                type="button"
                onClick={() => {
                  onNavigate('wishlist');
                  setMobileOpen(false);
                }}
                className="text-xs font-medium text-[#4A5438] hover:text-[#263214]"
              >
                {trEnFr(lang, `Favoriler (${wishlistCount})`, `Wishlist (${wishlistCount})`, `Favoris (${wishlistCount})`)}
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAccount();
                  setMobileOpen(false);
                }}
                className="text-xs font-medium text-[#4A5438] hover:text-[#263214]"
              >
                {trEnFr(lang, 'Hesabım', 'Account', 'Compte')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('track');
                  setMobileOpen(false);
                }}
                className="text-xs font-medium text-[#4A5438] hover:text-[#263214]"
              >
                {t('nav.track')}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
