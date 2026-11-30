import { Instagram, Lock, Mail, MessageCircle, Phone } from 'lucide-react';
import type { Language, LegalDocument, SiteContent } from '../types';
import { trEnFr } from '../i18n/translations';
import { MinibaLogo } from './MinibaLogo';
import type { AppRoute } from './Navbar';

interface FooterProps {
  siteContent: SiteContent;
  legalDocs: LegalDocument[];
  lang: Language;
  onNavigate: (route: AppRoute, param?: string) => void;
}

const LEGAL_TITLE_MAP: Record<string, { en: string; fr: string }> = {
  kvkk: { en: 'KVKK Privacy Notice (Turkey)', fr: 'Avis de Confidentialité (KVKK)' },
  'mesafeli-satis-sozlesmesi': { en: 'Distance Sales Agreement', fr: 'Contrat de Vente à Distance' },
  'on-bilgilendirme-formu': { en: 'Pre-Information Form', fr: 'Formulaire d’Information Préalable' },
  'iade-ve-degisim-politikasi': { en: 'Returns & Exchanges Policy', fr: 'Politique de Retour & Échange' },
  'cerez-politikasi': { en: 'Cookie Policy', fr: 'Politique des Cookies' },
  'gizlilik-politikasi': { en: 'Privacy Policy', fr: 'Politique de Confidentialité' },
  'uyelik-sozlesmesi': { en: 'Membership Terms', fr: 'Conditions d’Adhésion' },
};

export function Footer({ siteContent, legalDocs, lang, onNavigate }: FooterProps) {
  return (
    <footer className="relative bg-[#1E2712] text-[#E5EAD8] mt-12 rounded-t-[40px] sm:rounded-t-[64px] overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <MinibaLogo variant="light" size="md" />
            <p className="text-sm text-[#B8C49E] leading-relaxed">
              {trEnFr(
                lang,
                'Miniklere sevgiyle hazırlanan %100 pamuk doğal bebek tekstil ürünleri ve pres/dikiş seçenekli kişiye özel tişört, sweatshirt ve hoodie atölyesi.',
                'Handmade 100% cotton natural baby textiles crafted with care, paired with our custom T-shirt, sweatshirt, and hoodie atelier.',
                'Textiles bébé faits main en pur coton 100 % et atelier de création sur mesure pour T-shirts, sweats et hoodies en pressage ou broderie.'
              )}
            </p>
            <div className="pt-2 flex items-center gap-2.5 text-xs">
              <a
                href={`https://wa.me/${siteContent.whatsappPhone}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C381B] text-[#FAFBF6] hover:bg-[#587223] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`https://instagram.com/${siteContent.instagramHandle.replace(/^@/, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C381B] text-[#FAFBF6] hover:bg-[#587223] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>{siteContent.instagramHandle}</span>
              </a>
            </div>
          </div>

          {/* Collections & Services */}
          <div className="space-y-3">
            <h3 className="font-editorial text-lg text-[#E4ECCE]">
              {trEnFr(lang, 'Koleksiyonlar & Stüdyo', 'Collections & Studio', 'Collections & Studio')}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C8D1B3]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('baby')}
                  className="hover:text-[#FAFBF6] transition-colors"
                >
                  {trEnFr(lang, 'Miniba Bebek Uyku Setleri', 'Miniba Baby Sleep Sets', 'Parures Miniba Bébé')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('designer')}
                  className="hover:text-[#FAFBF6] transition-colors"
                >
                  {trEnFr(lang, 'Kendi Tasarımını Oluştur', 'Design Studio (Tee, Sweat, Hoodie)', 'Studio Créatif (T-Shirt, Sweat, Hoodie)')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ready-designs')}
                  className="hover:text-[#FAFBF6] transition-colors"
                >
                  {trEnFr(lang, 'Hazır Tasarımlar', 'Ready-Made Designs', 'Modèles Prêts')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#FAFBF6] transition-colors"
                >
                  {trEnFr(lang, 'Sipariş Takip', 'Track Order', 'Suivre ma Commande')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#FAFBF6] transition-colors"
                >
                  {trEnFr(lang, 'İletişim & Destek', 'Contact & Support', 'Contact & Support')}
                </button>
              </li>
            </ul>
          </div>

          {/* Legal & Customer Policies */}
          <div className="space-y-3">
            <h3 className="font-editorial text-lg text-[#E4ECCE]">
              {trEnFr(lang, 'Yasal & Müşteri Politikaları', 'Legal & Policies', 'Mentions & Politiques')}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C8D1B3]">
              {legalDocs.map((doc) => {
                const mapped = LEGAL_TITLE_MAP[doc.slug];
                const title =
                  lang === 'fr' && mapped
                    ? mapped.fr
                    : lang === 'en' && mapped
                      ? mapped.en
                      : doc.title;
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate('legal', doc.slug)}
                      className="hover:text-[#FAFBF6] transition-colors text-left"
                    >
                      {title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Contact & Trust */}
          <div className="space-y-3">
            <h3 className="font-editorial text-lg text-[#E4ECCE]">
              {trEnFr(lang, 'İletişim & Ödeme', 'Contact & Payments', 'Contact & Paiements')}
            </h3>
            <div className="space-y-2.5 text-sm text-[#C8D1B3]">
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0 text-[#C9D29F]" />
                <a
                  href={`tel:+${siteContent.whatsappPhone}`}
                  className="hover:text-[#FAFBF6] tabular-nums"
                >
                  {siteContent.displayPhone}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-[#C9D29F]" />
                <a
                  href={`mailto:${siteContent.contactEmail}`}
                  className="hover:text-[#FAFBF6] break-all"
                >
                  {siteContent.contactEmail}
                </a>
              </p>
              <p className="text-xs text-[#A3B089] leading-relaxed pt-1">
                {trEnFr(
                  lang,
                  siteContent.workingHours,
                  'Monday – Saturday: 09:30 – 18:30 (TRT)',
                  'Lundi – Samedi : 09h30 – 18h30'
                )}
              </p>
              <p className="text-xs text-[#A3B089] leading-relaxed">
                {trEnFr(
                  lang,
                  'Ödeme seçenekleri: Wave Ödeme Sistemi, Kapıda Ödeme ve Banka Havale / EFT. Para birimleri: TL (₺), USD ($), EUR (€).',
                  'Payment options: Wave Payment System, Cash on Delivery & Bank Transfer. Supported currencies: TRY (₺), USD ($), EUR (€).',
                  'Paiements : Wave, Paiement à la Livraison et Virement Bancaire. Devises : TL (₺), USD ($), EUR (€).'
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-[#32401E] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A3B089]">
          <p>
            © {new Date().getFullYear()} Miniba Atelier.{' '}
            {trEnFr(lang, 'Tüm hakları saklıdır.', 'All rights reserved.', 'Tous droits réservés.')}
          </p>
          <div className="flex items-center gap-5">
            <span>
              {trEnFr(
                lang,
                'Wave · Kapıda Ödeme · Havale · TL / USD / EUR',
                'Wave · Cash on Delivery · Transfer · TRY / USD / EUR',
                'Wave · Livraison · Virement · TL / USD / EUR'
              )}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2A3619] text-[#C8D1B3] hover:text-[#FAFBF6] hover:bg-[#3A4A24] transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>{trEnFr(lang, 'Yönetim Paneli', 'Admin', 'Admin')}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
