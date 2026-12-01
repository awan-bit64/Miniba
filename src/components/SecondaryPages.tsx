import { useState } from 'react';
import {
  ChevronDown,
  Clock,
  Instagram,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  X,
} from 'lucide-react';
import type {
  Currency,
  CustomerUser,
  DesignTemplate,
  FaqItem,
  Language,
  LegalDocument,
  OrderRecord,
  PricingConfig,
  Product,
  SiteContent,
} from '../types';
import { ASSETS } from '../constants/assets';
import {
  formatPrice,
  localizeApprovalStatus,
  localizeCategory,
  localizeFaq,
  localizeProductName,
  localizeTemplate,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_ORDER,
  trEnFr,
} from '../i18n/translations';
import { localizeOrderStatus, ORDER_STATUS_META } from '../utils/orderStatus';
import { SafeImage } from './SafeImage';

// 1. ABOUT & FAQ PAGE
export function AboutPage({
  siteContent,
  faqs,
  lang = 'tr',
}: {
  siteContent: SiteContent;
  faqs: FaqItem[];
  lang?: Language;
}) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-20">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs tracking-[0.16em] text-[#587223] uppercase font-medium">
            {trEnFr(lang, 'Hakkımızda', 'About Us', 'À Propos')}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#263214] leading-tight">
            {trEnFr(
              lang,
              'Doğallıktan İlham Alan Bir Tasarım Atölyesi.',
              'A Boutique Atelier Inspired by Natural Craft.',
              'Un Atelier Boutique Inspiré par le Savoir-Faire Naturel.'
            )}
          </h1>
          <p className="text-base text-[#4A5438] leading-relaxed">
            {lang === 'tr'
              ? siteContent.aboutStory
              : lang === 'en'
                ? 'Born from a mother’s care, Miniba Atelier is built around natural cotton fabrics, quiet botanical aesthetics, and mindful craftsmanship rather than mass production.'
                : 'Né de l’attention d’une maman, Miniba Atelier privilégie les matières 100 % coton, une esthétique naturelle et une confection soignée loin de la production industrielle.'}
          </p>
          <p className="text-sm text-[#5E684B] leading-relaxed">
            {trEnFr(
              lang,
              'Bebeğinizin ilk uykusu için hazırlanan organik pamuk setlerdeki titizliğimizi, baskı veya nakışla sizin için ürettiğimiz tişört, sweatshirt ve hoodielerde de sürdürüyoruz.',
              'We carry the same quiet attention from our handmade 100% cotton baby sleep sets into every custom T-shirt, sweatshirt, and hoodie we press or embroider for you.',
              'Nous apportons le même soin minutieux de nos parures de lit bébé en coton naturel à chaque t-shirt, sweatshirt et hoodie que nous pressons ou brodons.'
            )}
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] border border-[#DDE3CE] bg-[#F2F4EB] overflow-hidden">
            <SafeImage
              src={ASSETS.atelierStory}
              alt={trEnFr(
                lang,
                'Miniba Atelier atölye işçiliği',
                'Miniba Atelier studio craftsmanship',
                'Savoir-faire Miniba Atelier'
              )}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="max-w-3xl">
        <p className="text-xs tracking-[0.16em] text-[#587223] uppercase font-medium mb-2">
          {trEnFr(lang, 'Merak Edilenler', 'Questions & Answers', 'Questions Fréquentes')}
        </p>
        <h2 className="font-editorial text-3xl sm:text-4xl text-[#263214] mb-8">
          {trEnFr(lang, 'Sıkça Sorulan Sorular', 'Frequently Asked Questions', 'Foire aux Questions')}
        </h2>
        <div className="divide-y divide-[#DDE3CE] border-y border-[#DDE3CE]">
          {faqs.map((faq) => {
            const loc = localizeFaq(faq, lang);
            const open = openFaqId === faq.id;
            return (
              <div key={faq.id} className="py-4">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaqId(open ? null : faq.id)}
                  className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#263214]"
                >
                  <span>{loc.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#587223] transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="mt-3 text-sm text-[#4A5438] leading-relaxed pr-8">{loc.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// 2. CONTACT PAGE
export function ContactPage({
  siteContent,
  lang = 'tr',
}: {
  siteContent: SiteContent;
  lang?: Language;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            trEnFr(lang, 'Mesaj gönderilemedi.', 'Could not send message.', 'Échec de l’envoi.')
        );
      } else {
        setSent(true);
      }
    } catch {
      setError(
        trEnFr(lang, 'Bağlantı hatası oluştu.', 'Network error.', 'Erreur réseau.')
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs tracking-[0.16em] text-[#587223] uppercase font-medium">
            {trEnFr(lang, 'İletişim', 'Contact', 'Contact')}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#263214]">
            {trEnFr(
              lang,
              'Atölyemizle Doğrudan İletişime Geçin.',
              'Reach Our Atelier Directly.',
              'Contactez Directement Notre Atelier.'
            )}
          </h1>
          <p className="text-sm text-[#4A5438] leading-relaxed">
            {trEnFr(
              lang,
              'Özel ölçü bebek uyku setleri, kişiye özel renk ve nakış talepleri veya mevcut siparişinizle ilgili tüm sorularınız için bize ulaşabilirsiniz.',
              'Reach out regarding custom baby sleep set dimensions, custom colors, bulk embroidery orders, or any existing order.',
              'Écrivez-nous pour les dimensions sur mesure, couleurs personnalisées, commandes brodées ou le suivi de votre colis.'
            )}
          </p>

          <div className="space-y-4 pt-4 border-t border-[#DDE3CE] text-sm text-[#263214]">
            <p className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#587223]" />
              <a href={`tel:+${siteContent.whatsappPhone}`} className="tabular-nums hover:underline">
                {siteContent.displayPhone}
              </a>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#587223]" />
              <a href={`mailto:${siteContent.contactEmail}`} className="hover:underline">
                {siteContent.contactEmail}
              </a>
            </p>
            <p className="flex items-center gap-3">
              <Instagram className="w-4 h-4 text-[#587223]" />
              <span>{siteContent.instagramHandle}</span>
            </p>
            <p className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#587223] mt-0.5 shrink-0" />
              <span>{siteContent.atelierAddress}</span>
            </p>
            <p className="text-xs text-[#5E684B]">{siteContent.workingHours}</p>
          </div>

          <a
            href={`https://wa.me/${siteContent.whatsappPhone}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {trEnFr(lang, 'WhatsApp Hattından Yaz', 'Message on WhatsApp', 'Écrire sur WhatsApp')}
            </span>
          </a>
        </div>

        <div className="lg:col-span-7">
          <div className="p-6 sm:p-8 bg-white border border-[#DDE3CE]">
            <h2 className="font-editorial text-2xl text-[#263214] mb-5">
              {trEnFr(lang, 'Mesaj Gönderin', 'Send a Message', 'Envoyer un message')}
            </h2>
            {sent ? (
              <div className="p-5 bg-[#FAFBF6] border border-[#DDE3CE] space-y-2">
                <p className="text-sm font-semibold text-[#263214]">
                  {trEnFr(lang, 'Mesajınız hazırlandı.', 'Message received.', 'Votre message est prêt.')}
                </p>
                <p className="text-xs text-[#5E684B]">
                  {trEnFr(
                    lang,
                    `Hızlı yanıt için mesajınızı WhatsApp destek hattımıza (${siteContent.displayPhone}) da iletebilirsiniz.`,
                    `For an immediate response, feel free to also reach us on WhatsApp (${siteContent.displayPhone}).`,
                    `Pour une réponse rapide, vous pouvez également nous écrire sur WhatsApp (${siteContent.displayPhone}).`
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="text-xs underline text-[#587223] pt-2"
                >
                  {trEnFr(lang, 'Yeni mesaj yaz', 'Write another message', 'Écrire un autre message')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="cnt-name" className="block text-xs text-[#4A5438] mb-1">
                    {trEnFr(lang, 'Ad Soyad *', 'Full Name *', 'Nom complet *')}
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                  />
                </div>
                <div>
                  <label htmlFor="cnt-email" className="block text-xs text-[#4A5438] mb-1">
                    {trEnFr(lang, 'E-posta *', 'Email *', 'E-mail *')}
                  </label>
                  <input
                    id="cnt-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                  />
                </div>
                <div>
                  <label htmlFor="cnt-msg" className="block text-xs text-[#4A5438] mb-1">
                    {trEnFr(lang, 'Mesajınız *', 'Message *', 'Votre message *')}
                  </label>
                  <textarea
                    id="cnt-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                  />
                </div>
                {error && <p className="text-xs text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="px-6 py-3 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors disabled:opacity-60"
                >
                  {sending
                    ? trEnFr(lang, 'Gönderiliyor...', 'Sending...', 'Envoi...')
                    : trEnFr(lang, 'Gönder', 'Send Message', 'Envoyer')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// 3. ORDER TRACKING PAGE
export function OrderTrackPage({
  lang = 'tr',
  currency = 'TRY',
  pricing,
}: {
  lang?: Language;
  currency?: Currency;
  pricing?: PricingConfig;
}) {
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const qs = email.trim() ? `?email=${encodeURIComponent(email.trim())}` : '';
      const res = await fetch(`/api/orders/track/${encodeURIComponent(code.trim())}${qs}`);
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            trEnFr(lang, 'Sipariş bulunamadı.', 'Order not found.', 'Commande introuvable.')
        );
      } else {
        setOrder(data.order);
      }
    } catch {
      setError(
        trEnFr(lang, 'Bağlantı hatası oluştu.', 'Network connection error.', 'Erreur de connexion.')
      );
    } finally {
      setLoading(false);
    }
  }

  const currentStep = order
    ? PRODUCTION_STATUS_LABELS[order.productionStatus]?.step || 1
    : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div>
        <p className="text-xs tracking-[0.16em] text-[#587223] uppercase font-medium mb-2">
          {trEnFr(lang, 'Canlı Takip', 'Live Tracking', 'Suivi en Direct')}
        </p>
        <h1 className="font-editorial text-4xl text-[#263214] mb-2">
          {trEnFr(lang, 'Sipariş Takip', 'Track Your Order', 'Suivi de Commande')}
        </h1>
        <p className="text-sm text-[#4A5438]">
          {trEnFr(
            lang,
            'Sipariş numaranızı girerek özel tasarım onayını, üretim aşamasını ve kargo durumunu anlık görüntüleyin.',
            'Enter your order code to inspect custom design approval, atelier production progress, and shipping details.',
            'Entrez votre numéro de commande pour suivre la validation atelier, la fabrication et la livraison.'
          )}
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="p-6 bg-white border border-[#DDE3CE] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <div>
          <label htmlFor="track-code" className="block text-xs text-[#4A5438] mb-1">
            {trEnFr(lang, 'Sipariş Kodu *', 'Order Code *', 'Code de commande *')}
          </label>
          <input
            id="track-code"
            type="text"
            required
            placeholder="MNB-26XXXXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full px-3 py-2.5 border border-[#D4DCC1] text-sm font-mono uppercase focus:outline-none focus:border-[#587223]"
          />
        </div>
        <div>
          <label htmlFor="track-email" className="block text-xs text-[#4A5438] mb-1">
            {trEnFr(lang, 'E-posta (Opsiyonel)', 'Email (Optional)', 'E-mail (Optionnel)')}
          </label>
          <input
            id="track-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="py-2.5 px-5 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] h-[42px]"
        >
          {loading
            ? trEnFr(lang, 'Sorgulanıyor...', 'Looking up...', 'Recherche...')
            : trEnFr(lang, 'Siparişi Sorgula', 'Track Order', 'Suivre')}
        </button>
      </form>

      {error && <p className="text-xs text-red-700">{error}</p>}

      {order && (
        <div className="p-6 sm:p-8 bg-white border border-[#DDE3CE] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EAEEE0]">
            <div>
              <p className="text-xs text-[#5E684B]">
                {trEnFr(lang, 'Sipariş No', 'Order Code', 'N° de commande')}
              </p>
              <p className="font-mono text-lg font-semibold text-[#263214]">{order.orderCode}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-xs text-[#5E684B]">
                {trEnFr(lang, 'Sipariş Durumu', 'Order Status', 'Statut de la commande')}
              </p>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
                  (ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending).badgeClass
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    (ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending).dotClass
                  }`}
                />
                {localizeOrderStatus(order.orderStatus, lang)}
              </span>
              <p className="text-[11px] text-[#587223]">
                {PRODUCTION_STATUS_LABELS[order.productionStatus]?.[lang] ||
                  PRODUCTION_STATUS_LABELS[order.productionStatus]?.tr}
              </p>
            </div>
          </div>

          {order.statusHistory && order.statusHistory.length > 0 && (
            <div className="p-4 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE] space-y-2">
              <p className="text-xs font-semibold text-[#263214]">
                {trEnFr(lang, 'Durum Güncellemeleri', 'Status History & Notes', 'Historique')}
              </p>
              {order.statusHistory.slice(0, 5).map((entry) => (
                <div key={entry.id} className="text-xs text-[#4A5438] flex flex-wrap justify-between gap-2 border-t border-[#EAEEE0] pt-1.5 first:border-0 first:pt-0">
                  <span>
                    <strong>{localizeOrderStatus(entry.status, lang)}</strong>
                    {entry.note ? ` — ${entry.note}` : ''}
                  </span>
                  <span className="text-[10px] text-[#76825F]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          {order.requiresApproval && (
            <div className="p-3.5 bg-[#F2F4EB] border border-[#C9D29F] text-xs text-[#263214] flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#587223] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  {trEnFr(lang, 'Atölye Tasarım Onayı:', 'Atelier Design Review:', 'Validation Atelier :')}{' '}
                  {localizeApprovalStatus(order.approvalStatus || 'pending_approval', lang)}
                </p>
                {order.approvalNote && (
                  <p className="text-[#4A5438]">{order.approvalNote}</p>
                )}
              </div>
            </div>
          )}

          {/* Production Timeline */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PRODUCTION_STATUS_ORDER.map((st) => {
              const meta = PRODUCTION_STATUS_LABELS[st];
              const done = meta.step <= currentStep;
              return (
                <div
                  key={st}
                  className={`p-2.5 border text-[11px] ${
                    done
                      ? 'border-[#587223] bg-[#F2F4EB] text-[#263214] font-medium'
                      : 'border-[#EAEEE0] text-[#8E9A74]'
                  }`}
                >
                  <span className="font-mono text-[10px] block mb-0.5">0{meta.step}</span>
                  <span>{meta[lang] || meta.tr}</span>
                </div>
              );
            })}
          </div>

          {order.trackingNumber && (
            <div className="p-3.5 bg-[#FAFBF6] border border-[#DDE3CE] text-xs flex items-center gap-2">
              <Package className="w-4 h-4 text-[#587223]" />
              <span>
                {trEnFr(lang, 'Kargo Takip', 'Carrier Tracking', 'Suivi colis')} (
                {order.cargoProvider.toUpperCase()}):{' '}
                <strong className="font-mono">{order.trackingNumber}</strong>
              </span>
            </div>
          )}

          <div className="space-y-3">
            {order.items.map((it) => (
              <div
                key={it.id}
                className="flex items-center justify-between text-xs border-b border-[#EAEEE0] pb-2"
              >
                <span>
                  {it.name} × {it.quantity} {it.size ? `(${it.size})` : ''}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatPrice(it.unitPrice * it.quantity, currency, lang, pricing?.exchangeRates)}
                </span>
              </div>
            ))}
            <div className="flex justify-between text-sm font-semibold pt-2 tabular-nums text-[#263214]">
              <span>{trEnFr(lang, 'Toplam', 'Total', 'Total')}</span>
              <span>{formatPrice(order.total, currency, lang, pricing?.exchangeRates)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 4. LEGAL DOCUMENT VIEWER
export function LegalPage({
  docs,
  activeSlug,
  lang = 'tr',
  onSelectSlug,
}: {
  docs: LegalDocument[];
  activeSlug: string;
  lang?: Language;
  onSelectSlug: (slug: string) => void;
}) {
  const active = docs.find((d) => d.slug === activeSlug) || docs[0];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <aside className="lg:col-span-3 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#587223] mb-3">
          {trEnFr(lang, 'Yasal Metinler', 'Legal & Policies', 'Mentions Légales')}
        </p>
        {docs.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => onSelectSlug(doc.slug)}
            className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
              active?.slug === doc.slug
                ? 'bg-[#587223] text-[#FAFBF6]'
                : 'text-[#4A5438] hover:bg-[#E7ECDA]'
            }`}
          >
            {doc.title}
          </button>
        ))}
      </aside>
      <article className="lg:col-span-9 p-6 sm:p-10 bg-white border border-[#DDE3CE] space-y-4">
        <h1 className="font-editorial text-3xl sm:text-4xl text-[#263214]">{active?.title}</h1>
        <p className="text-xs text-[#5E684B]">
          {trEnFr(lang, 'Son güncelleme', 'Last updated', 'Dernière mise à jour')}: {active?.updatedAt}
        </p>
        <div className="pt-4 border-t border-[#EAEEE0] whitespace-pre-line text-sm text-[#3A4428] leading-relaxed">
          {active?.content}
        </div>
      </article>
    </div>
  );
}

// 5. SEARCH MODAL
export function SearchModal({
  open,
  products,
  templates,
  lang = 'tr',
  currency = 'TRY',
  pricing,
  onClose,
  onOpenProduct,
  onCustomizeTemplate,
}: {
  open: boolean;
  products: Product[];
  templates: DesignTemplate[];
  lang?: Language;
  currency?: Currency;
  pricing?: PricingConfig;
  onClose: () => void;
  onOpenProduct: (slug: string) => void;
  onCustomizeTemplate: (tpl: DesignTemplate) => void;
}) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedProducts = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          localizeProductName(p, lang).toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
    : products.slice(0, 4);
  const matchedTemplates = q
    ? templates.filter((t) => {
        const loc = localizeTemplate(t, lang);
        return (
          t.name.toLowerCase().includes(q) ||
          loc.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#222B14]/45 flex items-start justify-center pt-16 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={trEnFr(lang, 'Site içi arama', 'Site search', 'Recherche')}
    >
      <div className="w-full max-w-2xl bg-[#FAFBF6] border border-[#DDE3CE] shadow-2xl overflow-hidden">
        <div className="p-4 bg-white border-b border-[#DDE3CE] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#587223]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={trEnFr(
              lang,
              'Uyku seti, müslin battaniye, tişört, hoodie ara...',
              'Search baby sleep sets, muslin blankets, T-shirts, hoodies...',
              'Rechercher parures bébé, mousseline, t-shirts, hoodies...'
            )}
            className="flex-1 text-sm bg-transparent focus:outline-none text-[#263214]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={trEnFr(lang, 'Aramayı kapat', 'Close search', 'Fermer la recherche')}
            className="p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-5 atelier-scroll">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#587223] font-medium mb-2">
              {q
                ? trEnFr(
                    lang,
                    `Ürün Sonuçları (${matchedProducts.length})`,
                    `Product Results (${matchedProducts.length})`,
                    `Produits (${matchedProducts.length})`
                  )
                : trEnFr(lang, 'Öne Çıkan Ürünler', 'Featured Products', 'Produits en vedette')}
            </p>
            {matchedProducts.length === 0 ? (
              <p className="text-xs text-[#5E684B]">
                {trEnFr(lang, 'Eşleşen ürün bulunamadı.', 'No matching products.', 'Aucun produit trouvé.')}
              </p>
            ) : (
              <div className="space-y-2">
                {matchedProducts.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onOpenProduct(p.slug);
                      onClose();
                    }}
                    className="w-full text-left p-2.5 bg-white border border-[#DDE3CE] hover:border-[#587223] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#263214]">
                        {localizeProductName(p, lang)}
                      </p>
                      <p className="text-[11px] text-[#5E684B]">
                        {localizeCategory(p.subcategory, lang)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#263214]">
                      {formatPrice(p.price, currency, lang, pricing?.exchangeRates)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {matchedTemplates.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#587223] font-medium mb-2">
                {trEnFr(
                  lang,
                  `Özelleştirilebilir Şablonlar (${matchedTemplates.length})`,
                  `Customizable Templates (${matchedTemplates.length})`,
                  `Modèles personnalisables (${matchedTemplates.length})`
                )}
              </p>
              <div className="space-y-2">
                {matchedTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onCustomizeTemplate(tpl);
                      onClose();
                    }}
                    className="w-full text-left p-2.5 bg-white border border-[#DDE3CE] hover:border-[#587223] flex items-center justify-between"
                  >
                    <span className="text-xs font-medium text-[#263214]">
                      {localizeTemplate(tpl, lang).name}
                    </span>
                    <span className="text-[11px] text-[#587223]">
                      {trEnFr(lang, 'Stüdyoda Aç →', 'Open in Studio →', 'Ouvrir dans le Studio →')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 6. CUSTOMER ACCOUNT MODAL (Bearer session held in React memory)
export function AccountModal({
  open,
  user,
  token,
  lang = 'tr',
  currency = 'TRY',
  pricing,
  onClose,
  onAuthenticated,
  onLogout,
  onOpenTrack,
  onOpenDashboard,
  onOpenAdmin,
}: {
  open: boolean;
  user: CustomerUser | null;
  token: string | null;
  lang?: Language;
  currency?: Currency;
  pricing?: PricingConfig;
  onClose: () => void;
  onAuthenticated: (user: CustomerUser, token: string) => void;
  onLogout: () => void;
  onOpenTrack: () => void;
  onOpenDashboard: () => void;
  onOpenAdmin: () => void;
}) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[] | null>(null);

  if (!open) return null;

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          tab === 'login' ? { email, password } : { name, email, phone, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            trEnFr(lang, 'İşlem başarısız.', 'Authentication failed.', 'Échec de connexion.')
        );
      } else {
        onAuthenticated(data.user, data.token);
      }
    } catch {
      setError(
        trEnFr(lang, 'Bağlantı hatası oluştu.', 'Network connection error.', 'Erreur de connexion.')
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadMyOrders() {
    if (!token) return;
    const res = await fetch('/api/auth/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#222B14]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={trEnFr(lang, 'Hesabım', 'My Account', 'Mon Compte')}
    >
      <div className="w-full max-w-md rounded-[28px] bg-[#FAFBF6] border border-[#DDE3CE] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-2xl text-[#263214]">
            {user
              ? trEnFr(lang, `Hoş geldin, ${user.name}`, `Welcome, ${user.name}`, `Bonjour, ${user.name}`)
              : trEnFr(lang, 'Miniba Hesabım', 'Miniba Account', 'Compte Miniba')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={trEnFr(lang, 'Pencereyi kapat', 'Close modal', 'Fermer')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-[20px] bg-white border border-[#DDE3CE] text-xs space-y-1">
              <p className="font-semibold text-[#263214]">{user.name}</p>
              <p className="text-[#5E684B]">{user.email}</p>
              {user.phone && <p className="text-[#5E684B]">{user.phone}</p>}
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDashboard();
              }}
              className="w-full py-3 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-semibold hover:bg-[#435818] transition-colors"
            >
              {trEnFr(
                lang,
                'Müşteri Panelimi Aç (Siparişler & Durum)',
                'Open My Dashboard (Orders & Status)',
                'Ouvrir Mon Espace Client'
              )}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={loadMyOrders}
                className="flex-1 py-2.5 rounded-full bg-white border border-[#D4DCC1] text-[#263214] text-xs font-medium hover:border-[#587223]"
              >
                {trEnFr(lang, 'Hızlı Sipariş Özeti', 'Quick Order Preview', 'Aperçu Commandes')}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2.5 rounded-full border border-[#D4DCC1] text-xs inline-flex items-center gap-1.5 hover:border-[#587223]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{trEnFr(lang, 'Çıkış', 'Sign Out', 'Déconnexion')}</span>
              </button>
            </div>

            {orders && (
              <div className="space-y-2 max-h-52 overflow-y-auto atelier-scroll">
                {orders.length === 0 ? (
                  <p className="text-xs text-[#5E684B]">
                    {trEnFr(
                      lang,
                      'Henüz kayıtlı siparişiniz yok.',
                      'No orders placed yet.',
                      'Aucune commande enregistrée.'
                    )}
                  </p>
                ) : (
                  orders.map((o) => {
                    const sm = ORDER_STATUS_META[o.orderStatus] || ORDER_STATUS_META.pending;
                    return (
                      <div
                        key={o.id}
                        className="p-3 rounded-[18px] bg-white border border-[#DDE3CE] text-xs flex justify-between items-center gap-2"
                      >
                        <div className="space-y-1">
                          <p className="font-mono font-semibold text-[#263214]">{o.orderCode}</p>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${sm.badgeClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${sm.dotClass}`} />
                            {localizeOrderStatus(o.orderStatus, lang)}
                          </span>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {formatPrice(o.total, currency, lang, pricing?.exchangeRates)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 border border-[#D4DCC1] bg-white">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-medium ${
                  tab === 'login' ? 'bg-[#587223] text-[#FAFBF6]' : 'text-[#5E684B]'
                }`}
              >
                {trEnFr(lang, 'Giriş Yap', 'Sign In', 'Connexion')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-medium ${
                  tab === 'register' ? 'bg-[#587223] text-[#FAFBF6]' : 'text-[#5E684B]'
                }`}
              >
                {trEnFr(lang, 'Üye Ol', 'Register', 'Inscription')}
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-3">
              {tab === 'register' && (
                <>
                  <input
                    type="text"
                    required
                    placeholder={trEnFr(lang, 'Ad Soyad', 'Full Name', 'Nom complet')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#D4DCC1] text-xs"
                  />
                  <input
                    type="tel"
                    placeholder={trEnFr(lang, 'Telefon (Opsiyonel)', 'Phone (Optional)', 'Téléphone (Optionnel)')}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#D4DCC1] text-xs"
                  />
                </>
              )}
              <input
                type="email"
                required
                placeholder={trEnFr(lang, 'E-posta adresi', 'Email address', 'Adresse e-mail')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D4DCC1] text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder={trEnFr(lang, 'Şifre (en az 6 karakter)', 'Password (min 6 chars)', 'Mot de passe (6 car. min)')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D4DCC1] text-xs"
              />
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
              >
                {loading
                  ? trEnFr(lang, 'İşleniyor...', 'Processing...', 'Traitement...')
                  : tab === 'login'
                    ? trEnFr(lang, 'Giriş Yap', 'Sign In', 'Se connecter')
                    : trEnFr(lang, 'Hesap Oluştur', 'Create Account', 'Créer un compte')}
              </button>
            </form>
          </div>
        )}

        <div className="pt-4 border-t border-[#DDE3CE] flex items-center justify-between text-xs text-[#5E684B]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTrack();
            }}
            className="hover:text-[#263214] underline"
          >
            {trEnFr(lang, 'Sipariş Takip', 'Track Order', 'Suivre ma commande')}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdmin();
            }}
            className="hover:text-[#263214] underline"
          >
            {trEnFr(lang, 'Atölye Yönetim Paneli', 'Atelier Admin', 'Admin Atelier')}
          </button>
        </div>
      </div>
    </div>
  );
}
